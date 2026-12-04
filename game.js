(() => {
  'use strict';

  const canvas = document.getElementById('apartmentCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  window.SRSApp?.hidePlaceholder?.();

  // ---------------- HẰNG SỐ & LỘ TRÌNH 10 CẤP ĐỘ TÒA NHÀ ----------------
  const GAME_STORAGE_KEY = 'cozy_apartment_sim_v1';
  const ROOMS_PER_FLOOR = 4;
  const MAX_FURNITURE_LEVEL = 3;
  const MAX_AMENITY_LEVEL = 3;
  const MAX_RESIDENT_LEVEL = 5;

  const CONTRACT_CATALOG = [
    {
      id: 'green_energy',
      title: 'Hợp Đồng Điện Xanh',
      icon: '🌿',
      pill: 'pill-sage',
      cost: 120,
      coinBonusPct: 4,
      satBonus: 0,
      desc: 'Tối ưu năng lượng mặt trời toàn tòa, cộng +4% Xu tiền thuê vĩnh viễn.'
    },
    {
      id: 'cozy_care',
      title: 'Hợp Đồng Chăm Sóc Cư Dân',
      icon: '💗',
      pill: 'pill-peach',
      cost: 150,
      coinBonusPct: 0,
      satBonus: 3,
      desc: 'Dịch vụ bảo trì & dọn phòng định kỳ, cộng +3% Hài lòng cho mọi cư dân.'
    },
    {
      id: 'smart_decor',
      title: 'Hợp Đồng Nội Thất Pastel',
      icon: '🛋️',
      pill: 'pill-butter',
      cost: 240,
      coinBonusPct: 6,
      satBonus: 2,
      desc: 'Đối tác thiết kế độc quyền, cộng +6% Xu tiền thuê và +2% Hài lòng.'
    },
    {
      id: 'vip_balcony',
      title: 'Hợp Đồng Ban Công VIP',
      icon: '🌸',
      pill: 'pill-lavender',
      cost: 360,
      coinBonusPct: 8,
      satBonus: 4,
      desc: 'Chăm sóc hoa tươi sân thượng mỗi tuần, cộng +8% Xu và +4% Hài lòng.'
    }
  ];
  const RENT_CYCLE_SEC = 22;

  const BUILDING_ROADMAP = [
    { level: 1, name: 'Nhà Trọ Sân Vườn', floors: 1, cost: 0, minSat: 0, minSrsLv2: 0, rewardDesc: 'Khởi đầu với Tầng trệt & 2 phòng Studio' },
    { level: 2, name: 'Chung Cư Mini', floors: 2, cost: 160, minSat: 65, minSrsLv2: 1, rewardDesc: 'Mở rộng Tầng 2 (P.201–P.204)' },
    { level: 3, name: 'Nhà Phố Xinh Xắn', floors: 2, cost: 280, minSat: 72, minSrsLv2: 2, rewardDesc: '+10% Tiền thuê toàn tòa & mở rộng tiện ích' },
    { level: 4, name: 'Khu Căn Hộ Ban Công Hoa', floors: 3, cost: 420, minSat: 76, minSrsLv2: 3, rewardDesc: 'Mở Tầng 3 Ban Công Hoa kính & rèm 2 lớp' },
    { level: 5, name: 'Khu Vườn Trên Mây', floors: 3, cost: 580, minSat: 80, minSrsLv2: 4, rewardDesc: '+12% Tiền thuê & tăng tỷ lệ đơn thưởng cư dân' },
    { level: 6, name: 'Tháp Pastel', floors: 4, cost: 780, minSat: 83, minSrsLv2: 5, rewardDesc: 'Mở Tầng 4 Ban Công Hoa (P.401–P.404)' },
    { level: 7, name: 'Khu Căn Hộ Nghệ Thuật', floors: 4, cost: 1020, minSat: 86, minSrsLv2: 6, rewardDesc: '+15% Tiền thuê & tăng Tim danh tiếng' },
    { level: 8, name: 'Chung Cư Cao Cấp', floors: 5, cost: 1320, minSat: 89, minSrsLv2: 7, rewardDesc: 'Mở Tầng 5 Cao Cấp (sàn xương cá, đèn chùm)' },
    { level: 9, name: 'Biệt Thự Ánh Nắng', floors: 5, cost: 1680, minSat: 92, minSrsLv2: 8, rewardDesc: '+20% Tiền thuê & mở khóa toàn bộ đặc quyền' },
    { level: 10, name: 'Đại Đô Thị Pastel', floors: 6, cost: 2150, minSat: 95, minSrsLv2: 10, rewardDesc: 'Mở Tầng 6 Đỉnh Cao (24 căn hộ hoàn chỉnh!)' }
  ];

  const FURNITURE_KEYS = ['bed', 'desk', 'sofa', 'wardrobe', 'lamp', 'bookshelf'];
  const FURNITURE_META = {
    bed: { name: 'Giường ngủ', icon: '🛏️', comfort: [0, 12, 24, 38] },
    desk: { name: 'Bàn học', icon: '💻', comfort: [0, 10, 20, 32] },
    sofa: { name: 'Sofa & Góc Chill', icon: '🛋️', comfort: [0, 12, 24, 38] },
    wardrobe: { name: 'Tủ quần áo', icon: '🚪', comfort: [0, 9, 18, 28] },
    lamp: { name: 'Đèn & Cây xanh', icon: '🪴', comfort: [0, 8, 16, 26] },
    bookshelf: { name: 'Giá sách', icon: '📚', comfort: [0, 11, 22, 34] }
  };

  const AMENITY_META = [
    {
      id: 'reception',
      name: 'Quầy Lễ Tân',
      icon: '🛎️',
      pill: 'pill-sage',
      desc: 'Đón tiếp cư dân chu đáo, tăng +4% Hài lòng toàn tòa mỗi cấp.'
    },
    {
      id: 'laundry',
      name: 'Phòng Giặt Tự Động',
      icon: '🧺',
      pill: 'pill-lavender',
      desc: 'Tiện nghi hiện đại, tăng +8% Tiền thuê toàn tòa mỗi cấp.'
    },
    {
      id: 'library',
      name: 'Thư Viện Chung',
      icon: '📚',
      pill: 'pill-butter',
      desc: 'Không gian học tập yên tĩnh, +5 Tim danh tiếng & +5% Tiền thuê mỗi cấp.'
    },
    {
      id: 'pool',
      name: 'Hồ Bơi Mini',
      icon: '🏊',
      pill: 'pill-peach',
      desc: 'Thư giãn chuẩn resort, +5% Hài lòng & +10% Tiền thuê mỗi cấp.'
    }
  ];

  const REQUEST_TYPES = [
    {
      id: 'cake',
      title: 'Xin Bánh Ngọt',
      icon: '🍰',
      quote: 'Hôm nay học chăm quá, mình thèm một miếng bánh kem dâu pastel!',
      rewardCoins: 65,
      rewardRep: 4
    },
    {
      id: 'boba',
      title: 'Xin Trà Sữa',
      icon: '🧋',
      quote: 'Chủ nhà ơi, cho mình order một ly trà sữa trân châu ít đường nhé!',
      rewardCoins: 60,
      rewardRep: 4
    },
    {
      id: 'decor',
      title: 'Đổi Đồ Nội Thất',
      icon: '🛋️',
      quote: 'Mình muốn đổi góc phòng thêm ấm cúng để ôn bài hiệu quả hơn!',
      rewardCoins: 80,
      rewardRep: 5
    }
  ];

  const PALETTE = {
    choco: '#5C4B43',
    chocoSoft: '#8A776C',
    cream: '#FDF8F0',
    card: '#FFFDF9',
    sage: '#CBE4C3',
    sageMid: '#A8C69F',
    sageDark: '#7FA574',
    peach: '#FADADD',
    peachMid: '#F4C2C2',
    peachDark: '#DFA2A2',
    butter: '#FCE694',
    butterSoft: '#FFF5CC',
    lavender: '#E6DDF5',
    lavenderDark: '#C8B8E6',
    mint: '#DDF2E8',
    woodLight: '#E8D3B5',
    woodMid: '#D4B58D',
    woodDark: '#B89166',
    roofMain: '#EBB9B3',
    glass: '#E3F3F5',
    glassHighlight: 'rgba(255, 255, 255, 0.72)',
    grass: '#A8C69F',
    grassLight: '#C2DBB8',
    soil: '#DFCBB6',
    warmGlow: 'rgba(255, 232, 174, 0.42)',
    gold: '#F2C55C',
    goldLight: '#FFE9A8'
  };

  // Không gian tọa độ 2D
  const WORLD = {
    width: 1620,
    groundY: 1840,
    floorH: 168,
    roomW: 294,
    shaftW: 96,
    buildingX: 174
  };
  WORLD.buildingW = WORLD.roomW * 4 + WORLD.shaftW;
  WORLD.shaftX = WORLD.buildingX + WORLD.roomW * 2;

  function getFloorBottomY(floor) {
    return WORLD.groundY - floor * WORLD.floorH;
  }

  function getFloorTopY(floor) {
    return WORLD.groundY - (floor + 1) * WORLD.floorH;
  }

  function getFloorTier(floor) {
    if (floor <= 0) return 'ground';
    if (floor <= 2) return 'studio';
    if (floor <= 4) return 'balcony';
    return 'luxury';
  }

  function getTierMeta(floor) {
    const tier = getFloorTier(floor);
    if (tier === 'studio') {
      return {
        tier,
        name: 'Phòng Studio',
        wallColors: ['#FCF7EC', '#FAF4E8', '#FDF8EE', '#FBF5EA'],
        wainscot: '#EFE3CF',
        accent: '#A8C69F'
      };
    }
    if (tier === 'balcony') {
      return {
        tier,
        name: 'Căn Hộ Ban Công Hoa',
        wallColors: ['#FDF3F4', '#F1FAF5', '#FDF5F2', '#F3FAF6'],
        wainscot: '#F4DFDF',
        accent: '#F4C2C2'
      };
    }
    return {
      tier: 'luxury',
      name: 'Căn Hộ Cao Cấp',
      wallColors: ['#F9F4FD', '#FBF7EE', '#F4F7FC', '#FCF5F2'],
      wainscot: '#E6DDF5',
      accent: '#C8B8E6'
    };
  }

  // ---------------- DANH SÁCH CƯ DÂN CHIBI ----------------
  const RESIDENT_POOL = [
    { name: 'Bé Thảo', role: 'Họa sĩ minh họa', hairColor: '#6B4C3B', hairStyle: 'bob', outfit: '#FADADD', accessory: 'bow' },
    { name: 'Mochi', role: 'Sinh viên thiết kế', hairColor: '#5C4033', hairStyle: 'buns', outfit: '#CBE4C3', accessory: 'glasses' },
    { name: 'Minh Khôi', role: 'Lập trình viên', hairColor: '#4A3A33', hairStyle: 'short', outfit: '#D8E6F5', accessory: 'headphones' },
    { name: 'Trà My', role: 'Thợ làm bánh', hairColor: '#8B5E47', hairStyle: 'long', outfit: '#FCE694', accessory: 'beret' },
    { name: 'Bơ', role: 'Kiến trúc sư', hairColor: '#B8834B', hairStyle: 'short', outfit: '#E6DDF5', accessory: 'glasses' },
    { name: 'Sữa', role: 'Nhà văn tự do', hairColor: '#6D4B3D', hairStyle: 'ponytail', outfit: '#FADADD', accessory: 'headband' },
    { name: 'Cốm', role: 'Biên tập viên', hairColor: '#4E382E', hairStyle: 'curly', outfit: '#CBE4C3', accessory: 'glasses' },
    { name: 'Hải Đăng', role: 'Nhạc sĩ indie', hairColor: '#563D31', hairStyle: 'curly', outfit: '#F5DFC4', accessory: 'headphones' },
    { name: 'Nhím', role: 'Chuyên viên làm gốm', hairColor: '#7A5442', hairStyle: 'bob', outfit: '#DCE8E2', accessory: 'scarf' },
    { name: 'Xoài', role: 'Nhiếp ảnh gia', hairColor: '#9C6B43', hairStyle: 'short', outfit: '#FCE694', accessory: 'beret' },
    { name: 'Hạt Dẻ', role: 'Giáo viên tiếng Anh', hairColor: '#5A3E32', hairStyle: 'long', outfit: '#E6DDF5', accessory: 'bow' },
    { name: 'Đậu Đỏ', role: 'Chủ tiệm hoa', hairColor: '#7B4E3C', hairStyle: 'buns', outfit: '#FADADD', accessory: 'headband' },
    { name: 'Mây', role: 'Nhà thiết kế nội thất', hairColor: '#664B3E', hairStyle: 'ponytail', outfit: '#CBE4C3', accessory: 'none' },
    { name: 'Táo', role: 'Barista', hairColor: '#4D372E', hairStyle: 'short', outfit: '#F3D7C4', accessory: 'scarf' },
    { name: 'Dâu Tây', role: 'Blogger du lịch', hairColor: '#8E5A45', hairStyle: 'long', outfit: '#FADADD', accessory: 'beret' },
    { name: 'Kẹo Bông', role: 'Dịch giả sách', hairColor: '#5F4337', hairStyle: 'bob', outfit: '#E6DDF5', accessory: 'glasses' }
  ];

  function getResidentProfileForRoom(roomId) {
    const num = parseInt(roomId, 10) || 101;
    const floor = Math.floor(num / 100);
    const idx = ((floor - 1) * 4 + ((num % 100) - 1)) % RESIDENT_POOL.length;
    const base = RESIDENT_POOL[(idx + RESIDENT_POOL.length) % RESIDENT_POOL.length];
    return { ...base, id: `res_${roomId}`, homeRoomId: roomId };
  }

  // ---------------- TRẠNG THÁI GAME & LƯU TRỮ LOCALSTORAGE ----------------
  function getRoomUnlockCost(floor, slotIndex) {
    const tierMult = floor <= 2 ? 1 : floor <= 4 ? 1.45 : 2.0;
    return Math.round((85 + (floor - 1) * 55 + slotIndex * 25) * tierMult);
  }

  function getRoomInviteCost(floor) {
    return 45 + (floor - 1) * 30;
  }

  function createDefaultRoomData(floor, slotIndex) {
    const furniture = { bed: 0, desk: 0, sofa: 0, wardrobe: 0, lamp: 0, bookshelf: 0 };
    const isStarter101 = floor === 1 && slotIndex === 0;
    const isStarter102 = floor === 1 && slotIndex === 1;

    if (isStarter101) {
      furniture.bed = 1;
      furniture.desk = 1;
      furniture.sofa = 1;
      furniture.lamp = 1;
    } else if (isStarter102) {
      furniture.bed = 1;
      furniture.desk = 1;
    }

    return {
      unlocked: isStarter101 || isStarter102,
      occupied: isStarter101,
      rentTimer: isStarter101 ? 10 : 0,
      pendingCoins: isStarter101 ? 65 : 0,
      satisfactionBonus: 0,
      residentLevel: 1,
      furniture
    };
  }

  function createDefaultGameState() {
    const rooms = {};
    for (let idx = 0; idx < ROOMS_PER_FLOOR; idx++) {
      rooms[`10${idx + 1}`] = createDefaultRoomData(1, idx);
    }
    return {
      version: 3,
      coins: 260,
      reputation: 30,
      buildingLevel: 1,
      floorsCount: 1,
      selectedRoomId: '101',
      amenities: {
        reception: 1,
        laundry: 0,
        library: 0,
        pool: 0
      },
      contracts: {},
      rooms
    };
  }

  let gameState = createDefaultGameState();

  function ensureFloorRoomsExist(floor) {
    for (let idx = 0; idx < ROOMS_PER_FLOOR; idx++) {
      const id = `${floor}0${idx + 1}`;
      if (!gameState.rooms[id]) {
        gameState.rooms[id] = createDefaultRoomData(floor, idx);
      } else {
        const fObj = gameState.rooms[id].furniture || {};
        // Quy đổi từ key 'rug' cũ sang 'sofa' nếu có
        if (typeof fObj.rug === 'number' && !fObj.sofa) {
          fObj.sofa = fObj.rug;
        }
        FURNITURE_KEYS.forEach(k => {
          if (typeof fObj[k] !== 'number') fObj[k] = 0;
        });
        gameState.rooms[id].furniture = fObj;
        if (typeof gameState.rooms[id].pendingCoins !== 'number') {
          gameState.rooms[id].pendingCoins = 0;
        }
        if (typeof gameState.rooms[id].residentLevel !== 'number') {
          gameState.rooms[id].residentLevel = 1;
        }
      }
    }
  }

  function loadGameState() {
    try {
      const raw = localStorage.getItem(GAME_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.coins !== 'number') return;

      const fresh = createDefaultGameState();
      fresh.coins = Math.max(0, parsed.coins);
      fresh.reputation = typeof parsed.reputation === 'number' ? parsed.reputation : 30;
      fresh.selectedRoomId = parsed.selectedRoomId || '101';

      if (parsed.buildingLevel) {
        fresh.buildingLevel = Math.max(1, Math.min(10, parsed.buildingLevel));
      } else if (parsed.floorsCount) {
        const matched = BUILDING_ROADMAP.find(b => b.floors >= parsed.floorsCount);
        fresh.buildingLevel = matched ? matched.level : 1;
      }

      const roadmapEntry = BUILDING_ROADMAP[fresh.buildingLevel - 1] || BUILDING_ROADMAP[0];
      fresh.floorsCount = Math.max(roadmapEntry.floors, Math.min(6, parsed.floorsCount || roadmapEntry.floors));

      if (parsed.amenities) {
        fresh.amenities = { ...fresh.amenities, ...parsed.amenities };
      }
      if (parsed.contracts && typeof parsed.contracts === 'object') {
        fresh.contracts = { ...parsed.contracts };
      }

      if (parsed.rooms) {
        if (parsed.version >= 2) {
          fresh.rooms = { ...fresh.rooms, ...parsed.rooms };
        } else {
          if (parsed.rooms['201']) {
            fresh.rooms['101'].occupied = true;
            fresh.rooms['101'].furniture.bed = Math.max(1, parsed.rooms['201'].furniture?.bed || 1);
          }
          if (parsed.rooms['202']?.occupied) {
            fresh.rooms['102'].occupied = true;
          }
        }
      }

      gameState = fresh;
      for (let f = 1; f <= gameState.floorsCount; f++) {
        ensureFloorRoomsExist(f);
      }
    } catch {
      gameState = createDefaultGameState();
    }
  }

  function saveGameState() {
    try {
      localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(gameState));
    } catch (err) {
      console.warn('Không thể lưu gameState:', err);
    }
  }

  // ---------------- BỐ CỤC HÌNH HỌC CÁC PHÒNG ----------------
  let apartments = [];

  function rebuildApartmentsLayout() {
    apartments = [];
    for (let f = 1; f <= gameState.floorsCount; f++) {
      ensureFloorRoomsExist(f);
      const tierMeta = getTierMeta(f);
      const fy = getFloorBottomY(f);
      const topY = getFloorTopY(f);

      for (let i = 0; i < ROOMS_PER_FLOOR; i++) {
        const id = `${f}0${i + 1}`;
        const isLeftWing = i < 2;
        const x = isLeftWing
          ? WORLD.buildingX + i * WORLD.roomW
          : WORLD.shaftX + WORLD.shaftW + (i - 2) * WORLD.roomW;

        const w = WORLD.roomW;
        const h = WORLD.floorH;
        const hasBalcony = f >= 3;
        const balconyW = f >= 5 ? 62 : hasBalcony ? 50 : 0;
        const innerLeft = x + 10;
        const innerRight = x + w - 10 - balconyW;
        const innerW = innerRight - innerLeft;

        // 4 khu vực tương tác nội thất chính trên canvas (mọi 6 món đều hiển thị)
        const slots = [
          { key: 'bed', x: innerLeft + 2, y: fy - 52, w: 68, h: 44 },
          { key: 'desk', x: innerLeft + Math.round(innerW * 0.32), y: fy - 56, w: 54, h: 48 },
          { key: 'sofa', x: innerLeft + Math.round(innerW * 0.58), y: fy - 46, w: 56, h: 38 },
          { key: 'wardrobe', x: innerRight - 36, y: fy - 76, w: 34, h: 68 }
        ];

        apartments.push({
          id,
          code: `P.${id}`,
          floor: f,
          slotIndex: i,
          tier: tierMeta.tier,
          tierName: tierMeta.name,
          x,
          y: topY,
          fy,
          w,
          h,
          balconyW,
          balconyX: x + w - balconyW,
          wallColor: tierMeta.wallColors[i % tierMeta.wallColors.length],
          wainscot: tierMeta.wainscot,
          accent: tierMeta.accent,
          unlockCost: getRoomUnlockCost(f, i),
          inviteCost: getRoomInviteCost(f),
          slots
        });
      }
    }
  }

  // ---------------- TÍNH TOÁN CHỈ SỐ & ĐIỀU KIỆN LÊN CẤP ----------------
  function getSrsMasteredCount() {
    const words = window.SRSApp?.getWords?.() || [];
    return words.filter(w => (w.level || 0) >= 2).length;
  }

  function getRoomFurnitureTotalLevels(roomId) {
    const r = gameState.rooms[roomId];
    if (!r || !r.furniture) return 0;
    return FURNITURE_KEYS.reduce((sum, k) => sum + (r.furniture[k] || 0), 0);
  }

  function getRoomComfort(roomId) {
    const r = gameState.rooms[roomId];
    if (!r || !r.furniture) return 0;
    return FURNITURE_KEYS.reduce((sum, key) => {
      const lv = Math.min(MAX_FURNITURE_LEVEL, r.furniture[key] || 0);
      return sum + (FURNITURE_META[key]?.comfort?.[lv] || 0);
    }, 0);
  }

  function getContractBuffs() {
    let coinPct = 0;
    let satBonus = 0;
    CONTRACT_CATALOG.forEach(c => {
      if (gameState.contracts?.[c.id]) {
        coinPct += c.coinBonusPct;
        satBonus += c.satBonus;
      }
    });
    return { coinPct, satBonus };
  }

  function getRoomSatisfaction(roomId) {
    const r = gameState.rooms[roomId];
    if (!r) return 0;
    const comfort = getRoomComfort(roomId);
    const floor = Math.floor((parseInt(roomId, 10) || 101) / 100);
    const tierBonus = floor >= 5 ? 10 : floor >= 3 ? 5 : 0;
    const amenityBonus = (gameState.amenities.reception || 0) * 4 + (gameState.amenities.pool || 0) * 5;
    const contractBonus = getContractBuffs().satBonus;
    const raw = 58 + Math.round(comfort * 0.18) + tierBonus + amenityBonus + contractBonus + Math.round(r.satisfactionBonus || 0);
    return Math.max(55, Math.min(100, raw));
  }

  function getAverageSatisfaction() {
    const occupied = apartments.filter(a => gameState.rooms[a.id]?.occupied);
    if (!occupied.length) return 68 + (gameState.amenities.reception || 0) * 4;
    const total = occupied.reduce((sum, a) => sum + getRoomSatisfaction(a.id), 0);
    return Math.round(total / occupied.length);
  }

  function getGlobalRentMultiplier() {
    const amenityPct =
      (gameState.amenities.laundry || 0) * 0.08 +
      (gameState.amenities.library || 0) * 0.05 +
      (gameState.amenities.pool || 0) * 0.10;
    const levelPct = (gameState.buildingLevel - 1) * 0.05;
    const contractPct = getContractBuffs().coinPct / 100;
    return 1 + amenityPct + levelPct + contractPct;
  }

  function getRoomBonusPercent(roomId) {
    const r = gameState.rooms[roomId];
    const furnPct = getRoomFurnitureTotalLevels(roomId) * 5;
    const resLv = Math.max(1, r?.residentLevel || 1);
    const resPct = (resLv - 1) * 12;
    const contractPct = getContractBuffs().coinPct;
    return furnPct + resPct + contractPct;
  }

  function getRoomRentPerCycle(roomId) {
    const r = gameState.rooms[roomId];
    if (!r) return 0;
    const floor = Math.floor((parseInt(roomId, 10) || 101) / 100);
    const baseByFloor = 18 + (floor - 1) * 9;
    const furnBonusPct = getRoomFurnitureTotalLevels(roomId) * 0.05;
    const resLvBonusPct = (Math.max(1, r.residentLevel || 1) - 1) * 0.12;
    const satFactor = 0.8 + getRoomSatisfaction(roomId) / 250;
    return Math.round(baseByFloor * (1 + furnBonusPct + resLvBonusPct) * getGlobalRentMultiplier() * satFactor);
  }

  function getCurrentRoadmapInfo() {
    return BUILDING_ROADMAP[Math.min(BUILDING_ROADMAP.length - 1, gameState.buildingLevel - 1)];
  }

  function getNextRoadmapInfo() {
    if (gameState.buildingLevel >= BUILDING_ROADMAP.length) return null;
    return BUILDING_ROADMAP[gameState.buildingLevel];
  }

  function checkLevelUpEligibility() {
    const next = getNextRoadmapInfo();
    if (!next) return { eligible: false, next: null };
    const coinsOk = gameState.coins >= next.cost;
    const sat = getAverageSatisfaction();
    const satOk = sat >= next.minSat;
    const srsLv2 = getSrsMasteredCount();
    const srsOk = srsLv2 >= next.minSrsLv2;
    return {
      eligible: coinsOk && satOk && srsOk,
      next,
      coinsOk,
      sat,
      satOk,
      srsLv2,
      srsOk
    };
  }

  // ---------------- THAM CHIẾU DOM ----------------
  const dom = {
    buildingTitle: document.getElementById('buildingTitle'),
    buildingLevel: document.getElementById('buildingLevel'),
    buildingFloors: document.getElementById('buildingFloors'),
    hudSatisfaction: document.getElementById('hudSatisfaction'),
    hudReputation: document.getElementById('hudReputation'),
    hudCoins: document.getElementById('hudCoins'),
    floorRail: document.getElementById('floorRail'),
    selectedRoomCode: document.getElementById('selectedRoomCode'),
    selectedResidentName: document.getElementById('selectedResidentName'),
    selectedRoomCoins: document.getElementById('selectedRoomCoins'),
    btnCollectDouble: document.getElementById('btnCollectDouble'),
    btnCollectQuick: document.getElementById('btnCollectQuick'),
    btnOpenRoomFurniture: document.getElementById('btnOpenRoomFurniture'),
    btnCollectAll: document.getElementById('btnCollectAll'),
    btnZoomOut: document.getElementById('btnZoomOut'),
    btnZoomIn: document.getElementById('btnZoomIn'),
    zoomPercent: document.getElementById('zoomPercent'),
    navTabs: document.querySelectorAll('.nav-tab[data-panel-tab]'),
    levelTabText: document.querySelector('.nav-tab[data-panel-tab="level"] span:last-child'),
    ordersTabText: document.querySelector('.nav-tab[data-panel-tab="orders"] span:last-child'),

    // Modal xác nhận mở phòng / mời thuê
    roomActionModal: document.getElementById('modalRoomAction'),
    roomActionTitle: document.getElementById('roomActionTitle'),
    roomActionBody: document.getElementById('roomActionBody'),
    btnCloseRoomAction: document.getElementById('btnCloseRoomAction'),
    btnCancelRoomAction: document.getElementById('btnCancelRoomAction'),
    btnConfirmRoomAction: document.getElementById('btnConfirmRoomAction'),

    // Modal Lộ Trình Cấp Độ [2]
    levelModal: document.getElementById('modalLevelRoadmap'),
    levelModalBadge: document.getElementById('levelModalBadge'),
    levelModalTitle: document.getElementById('levelModalTitle'),
    levelModalBody: document.getElementById('levelModalBody'),
    btnCloseLevelModal: document.getElementById('btnCloseLevelModal'),

    // Modal Nội Thất [4]
    furnModal: document.getElementById('modalRoomFurniture'),
    furnModalBadge: document.getElementById('furnModalBadge'),
    furnModalTitle: document.getElementById('furnModalTitle'),
    furnRentBonusSummary: document.getElementById('furnRentBonusSummary'),
    furnPreviewCanvas: document.getElementById('furniturePreviewCanvas'),
    lightingToggleGroup: document.getElementById('lightingToggleGroup'),
    furnGridList: document.getElementById('furnitureGridList'),
    btnCloseFurnModal: document.getElementById('btnCloseFurnModal'),

    // Modal Tiện Ích [5]
    amenitiesModal: document.getElementById('modalAmenities'),
    amenitiesGridList: document.getElementById('amenitiesGridList'),
    btnCloseAmenitiesModal: document.getElementById('btnCloseAmenitiesModal'),

    // Modal Yêu Cầu Cư Dân [8]
    requestModal: document.getElementById('modalResidentRequest'),
    requestRoomBadge: document.getElementById('requestRoomBadge'),
    requestCardBox: document.getElementById('requestCardBox'),
    btnCloseRequestModal: document.getElementById('btnCloseRequestModal'),
    btnReqDecline: document.getElementById('btnReqDecline'),
    btnReqSwap: document.getElementById('btnReqSwap'),
    btnReqSolve: document.getElementById('btnReqSolve'),
    btnReqGoRoom: document.getElementById('btnReqGoRoom'),

    // Modal Thi Đặc Biệt (Thăng Cấp 3 câu / Siêu Khó 0 Sai 1/4 / Thu x2 Cloze)
    examModal: document.getElementById('modalSpecialExam'),
    examModeBadge: document.getElementById('examModeBadge'),
    examProgressBadge: document.getElementById('examProgressBadge'),
    examModalTitle: document.getElementById('examModalTitle'),
    examModalBody: document.getElementById('examModalBody'),
    btnCloseSpecialExam: document.getElementById('btnCloseSpecialExam'),

    // Modal Tổng Hợp Phòng [3]
    roomsModal: document.getElementById('modalRoomsSummary'),
    roomsModalBadge: document.getElementById('roomsModalBadge'),
    roomsSummaryToolbar: document.getElementById('roomsSummaryToolbar'),
    roomsSummaryBody: document.getElementById('roomsSummaryBody'),
    btnCloseRoomsModal: document.getElementById('btnCloseRoomsModal'),

    // Modal BBQ & Xếp Hạng [6]
    bbqModal: document.getElementById('modalBbqRank'),
    bbqModalBody: document.getElementById('bbqModalBody'),
    btnCloseBbqModal: document.getElementById('btnCloseBbqModal'),

    // Modal Hợp Đồng [7]
    contractsModal: document.getElementById('modalContracts'),
    contractsActiveSummary: document.getElementById('contractsActiveSummary'),
    contractsGridList: document.getElementById('contractsGridList'),
    btnCloseContractsModal: document.getElementById('btnCloseContractsModal'),

    // Modal Hồ Sơ Cư Dân [9]
    residentsModal: document.getElementById('modalResidentsList'),
    residentsCountBadge: document.getElementById('residentsCountBadge'),
    residentsGridList: document.getElementById('residentsGridList'),
    btnCloseResidentsModal: document.getElementById('btnCloseResidentsModal'),

    toast: document.getElementById('toast')
  };

  function escapeHtml(str = '') {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => dom.toast.classList.add('hidden'), 2600);
  }

  function updateHud() {
    const info = getCurrentRoadmapInfo();
    if (dom.buildingTitle) {
      dom.buildingTitle.innerHTML = `
        <span>${escapeHtml(info.name)}</span>
        <span class="brand-sep">•</span>
        <span id="buildingLevel">Lv.${gameState.buildingLevel}</span>
        <span class="brand-sep">•</span>
        <span id="buildingFloors">${gameState.floorsCount}T</span>
      `;
    }
    if (dom.levelTabText) dom.levelTabText.textContent = `Lv. ${gameState.buildingLevel}`;
    if (dom.hudSatisfaction) dom.hudSatisfaction.textContent = `${getAverageSatisfaction()}%`;
    if (dom.hudReputation) dom.hudReputation.textContent = Math.floor(gameState.reputation);
    if (dom.hudCoins) dom.hudCoins.textContent = Math.floor(gameState.coins);

    const activeReqCount = residents.filter(r => r.activeRequest).length;
    if (dom.ordersTabText) {
      dom.ordersTabText.textContent = activeReqCount > 0 ? `Đơn (${activeReqCount})` : 'Đơn';
    }

    updateSelectionBar();
  }

  function updateSelectionBar() {
    const apt = apartments.find(a => a.id === gameState.selectedRoomId) || apartments[0];
    if (!apt) return;
    const r = gameState.rooms[apt.id];
    const profile = getResidentProfileForRoom(apt.id);

    if (dom.selectedRoomCode) dom.selectedRoomCode.textContent = apt.code;
    if (dom.selectedResidentName) {
      if (!r.unlocked) dom.selectedResidentName.textContent = 'Chưa mở khóa';
      else if (!r.occupied) dom.selectedResidentName.textContent = 'Phòng trống';
      else dom.selectedResidentName.textContent = profile.name;
    }

    const pending = Math.floor(r.pendingCoins || 0);
    const perCycle = getRoomRentPerCycle(apt.id);
    if (dom.selectedRoomCoins) {
      dom.selectedRoomCoins.textContent = r.occupied
        ? pending > 0
          ? `🪙 ${pending} xu`
          : `🪙 ${perCycle} xu/lượt`
        : `🪙 ${r.unlocked ? apt.inviteCost : apt.unlockCost} xu`;
    }
  }

  let activeFloorBtn = 1;

  function renderFloorRail() {
    if (!dom.floorRail) return;
    const buttons = [];
    for (let f = gameState.floorsCount; f >= 0; f--) {
      const title = f === 0 ? 'Tầng trệt (Tiện ích chung)' : `Tầng ${f} (${getTierMeta(f).name})`;
      const activeCls = activeFloorBtn === f ? 'active' : '';
      buttons.push(`<button class="floor-btn ${activeCls}" type="button" data-floor="${f}" title="${title}">T${f}</button>`);
    }
    dom.floorRail.innerHTML = buttons.join('');
    dom.floorRail.querySelectorAll('.floor-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        focusFloor(Number(btn.dataset.floor));
        e.currentTarget.blur();
      });
    });
  }

  function syncFloorRailActive() {
    if (!dom.floorRail) return;
    const estimated = Math.round((WORLD.groundY - camera.targetY) / WORLD.floorH - 0.5);
    const clamped = Math.max(0, Math.min(gameState.floorsCount, estimated));
    if (clamped !== activeFloorBtn) {
      activeFloorBtn = clamped;
      dom.floorRail.querySelectorAll('.floor-btn').forEach(b => {
        b.classList.toggle('active', Number(b.dataset.floor) === activeFloorBtn);
      });
    }
  }

  // ---------------- CAMERA ----------------
  const camera = {
    x: WORLD.width / 2,
    y: WORLD.groundY - WORLD.floorH * 1.1,
    zoom: 1.0,
    targetX: WORLD.width / 2,
    targetY: WORLD.groundY - WORLD.floorH * 1.1,
    targetZoom: 1.0,
    minZoom: 0.48,
    maxZoom: 1.85,
    isDragging: false,
    dragMoved: 0,
    dragStartX: 0,
    dragStartY: 0,
    camStartX: 0,
    camStartY: 0,
    userMoved: false
  };

  let viewW = 1200;
  let viewH = 720;
  let dpr = 1;
  let hoveredTarget = null;

  function getRoofTopY() {
    return getFloorTopY(gameState.floorsCount) - 95;
  }

  function clampCamera() {
    const minY = getRoofTopY() - 80;
    const maxY = WORLD.groundY + 70;
    camera.targetX = Math.max(240, Math.min(WORLD.width - 240, camera.targetX));
    camera.targetY = Math.max(minY, Math.min(maxY, camera.targetY));
    camera.targetZoom = Math.max(camera.minZoom, Math.min(camera.maxZoom, camera.targetZoom));
    syncFloorRailActive();
  }

  function updateZoomReadout() {
    if (dom.zoomPercent) dom.zoomPercent.textContent = `${Math.round(camera.zoom * 100)}%`;
  }

  function focusFloor(floor, instant = false) {
    const clamped = Math.max(0, Math.min(gameState.floorsCount, floor));
    activeFloorBtn = clamped;
    camera.userMoved = true;
    camera.targetX = WORLD.width / 2;
    camera.targetY = getFloorBottomY(clamped) - WORLD.floorH * 0.52;
    if (camera.targetZoom < 0.8) camera.targetZoom = 0.96;
    clampCamera();
    if (instant) {
      camera.x = camera.targetX;
      camera.y = camera.targetY;
      camera.zoom = camera.targetZoom;
    }
    renderFloorRail();
  }

  function focusRoom(roomId) {
    const apt = apartments.find(a => a.id === roomId);
    if (!apt) return;
    gameState.selectedRoomId = apt.id;
    camera.userMoved = true;
    camera.targetX = apt.x + apt.w / 2;
    camera.targetY = apt.fy - WORLD.floorH * 0.5;
    camera.targetZoom = Math.max(1.05, camera.targetZoom);
    clampCamera();
    updateSelectionBar();
  }

  function fitBuildingOverview(instant = false) {
    const totalH = (gameState.floorsCount + 1) * WORLD.floorH + 170;
    const fitX = (viewW - 140) / (WORLD.buildingW + 120);
    const fitY = (viewH - 210) / totalH;
    camera.targetZoom = Math.max(camera.minZoom, Math.min(1.08, Math.min(fitX, fitY)));
    camera.targetX = WORLD.width / 2;
    camera.targetY = (getRoofTopY() + WORLD.groundY) / 2 + 12;
    clampCamera();
    if (instant) {
      camera.x = camera.targetX;
      camera.y = camera.targetY;
      camera.zoom = camera.targetZoom;
    }
  }

  function syncCanvasSize(firstRun = false) {
    const rect = canvas.parentElement.getBoundingClientRect();
    viewW = Math.max(320, rect.width);
    viewH = Math.max(240, rect.height);
    dpr = window.devicePixelRatio || 1;
    const tw = Math.floor(viewW * dpr);
    const th = Math.floor(viewH * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    if (firstRun || !camera.userMoved) fitBuildingOverview(firstRun);
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - viewW / 2) / camera.zoom + camera.x,
      y: (sy - viewH / 2) / camera.zoom + camera.y
    };
  }

  // ---------------- HIỆU ỨNG PHÁO HOA PASTEL, HẠT & THANG MÁY ----------------
  const sparkles = [];
  const floatingCoins = [];
  const waterDrops = [];
  const chimneyPuffs = [];
  let puffTimer = 0;

  const clouds = [
    { x: 180, yOffset: -90, s: 1.0, speed: 7 },
    { x: 640, yOffset: -140, s: 0.9, speed: 5.5 },
    { x: 1180, yOffset: -105, s: 1.15, speed: 6.2 },
    { x: 1460, yOffset: -60, s: 0.8, speed: 4.8 }
  ];

  const elevator = {
    y: getFloorBottomY(0),
    targetFloor: 0,
    waitTimer: 2.5
  };

  function spawnSparkles(wx, wy, count = 20) {
    const colors = ['#FCE694', '#FADADD', '#CBE4C3', '#E6DDF5', '#FFFDF9'];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 35 + Math.random() * 85;
      sparkles.push({
        x: wx + (Math.random() - 0.5) * 24,
        y: wy + (Math.random() - 0.5) * 18,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: 3.5 + Math.random() * 4.5,
        color: colors[i % colors.length],
        age: 0,
        maxAge: 0.8 + Math.random() * 0.55,
        isStar: i % 2 === 0
      });
    }
  }

  function spawnFireworks(centerX, centerY) {
    const bursts = [
      { dx: -180, dy: -40 },
      { dx: 0, dy: -85 },
      { dx: 180, dy: -35 },
      { dx: -95, dy: 20 },
      { dx: 110, dy: 15 }
    ];
    const colors = ['#FADADD', '#CBE4C3', '#FCE694', '#E6DDF5', '#FFBFD3', '#FFFDF9'];
    bursts.forEach((b, bIdx) => {
      setTimeout(() => {
        for (let i = 0; i < 32; i++) {
          const a = (Math.PI * 2 * i) / 32 + (Math.random() - 0.5) * 0.2;
          const spd = 55 + Math.random() * 145;
          sparkles.push({
            x: centerX + b.dx,
            y: centerY + b.dy,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 55,
            size: 4.5 + Math.random() * 5,
            color: colors[(i + bIdx) % colors.length],
            age: 0,
            maxAge: 1.15 + Math.random() * 0.65,
            isStar: true
          });
        }
      }, bIdx * 160);
    });
  }

  function spawnFloatingCoin(wx, wy, text) {
    floatingCoins.push({
      x: wx,
      y: wy,
      text: typeof text === 'number' ? `🪙 +${text}` : text,
      age: 0,
      maxAge: 1.9
    });
  }

  function spawnWaterDrop(wx, wy) {
    waterDrops.push({
      x: wx + (Math.random() - 0.5) * 8,
      y: wy,
      vy: 42 + Math.random() * 24,
      age: 0,
      maxAge: 0.55
    });
  }

  // ---------------- CƯ DÂN CHIBI & BONG BÓNG YÊU CẦU ----------------
  const EMOTIONS = ['heart', 'music', 'coffee', 'book', 'flower'];
  let residents = [];
  let requestSpawnTimer = 9;

  function createResidentEntity(profile, roomId, x, floor) {
    const fy = getFloorBottomY(floor);
    return {
      ...profile,
      roomId,
      x,
      y: fy,
      floor,
      facing: Math.random() < 0.5 ? 1 : -1,
      state: 'idle',
      stateTimer: 1.5 + Math.random() * 2.5,
      targetX: x,
      pendingAction: null,
      walkPhase: Math.random() * 6,
      idlePhase: Math.random() * 6,
      blinkTimer: 2 + Math.random() * 3,
      isBlinking: false,
      waterTimer: 0,
      speed: 48 + Math.random() * 14,
      bubble: null,
      bubbleCooldown: 3 + Math.random() * 6,
      activeRequest: null // { id, title, icon, quote, rewardCoins, rewardRep }
    };
  }

  function syncResidentsWithState() {
    const existingByRoom = new Map(residents.map(r => [r.roomId, r]));
    const nextList = [];

    const staffDefs = [
      {
        roomId: 'ground_reception',
        name: 'Lina',
        role: 'Lễ tân tòa nhà',
        hairColor: '#5C4236',
        hairStyle: 'long',
        outfit: '#CBE4C3',
        accessory: 'headband',
        x: WORLD.buildingX + 145
      },
      {
        roomId: 'ground_cafe',
        name: 'Gạo',
        role: 'Quản lý Tiện Ích',
        hairColor: '#8B624B',
        hairStyle: 'short',
        outfit: '#FCE694',
        accessory: 'beret',
        x: WORLD.shaftX + WORLD.shaftW + 260
      }
    ];

    staffDefs.forEach(s => {
      if (existingByRoom.has(s.roomId)) nextList.push(existingByRoom.get(s.roomId));
      else nextList.push(createResidentEntity({ ...s, id: s.roomId }, s.roomId, s.x, 0));
    });

    apartments.forEach(apt => {
      const r = gameState.rooms[apt.id];
      if (!r || !r.unlocked || !r.occupied) return;
      if (existingByRoom.has(apt.id)) {
        const ent = existingByRoom.get(apt.id);
        ent.y = apt.fy;
        nextList.push(ent);
      } else {
        const profile = getResidentProfileForRoom(apt.id);
        const ent = createResidentEntity(profile, apt.id, apt.x + apt.w * 0.45, apt.floor);
        triggerBubble(ent, 'heart', 3.5);
        nextList.push(ent);
      }
    });

    residents = nextList;
  }

  function triggerBubble(res, type = null, duration = 3.2) {
    res.bubble = {
      type: type || EMOTIONS[Math.floor(Math.random() * EMOTIONS.length)],
      age: 0,
      duration
    };
  }

  function maybeSpawnResidentRequest(dt) {
    const tenants = residents.filter(r => !r.roomId.startsWith('ground_'));
    if (!tenants.length) return;
    const currentActive = tenants.filter(r => r.activeRequest).length;
    if (currentActive >= Math.min(2, tenants.length)) return;

    requestSpawnTimer -= dt;
    if (requestSpawnTimer <= 0) {
      requestSpawnTimer = 18 + Math.random() * 14;
      const candidates = tenants.filter(r => !r.activeRequest);
      if (!candidates.length) return;
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      const req = REQUEST_TYPES[Math.floor(Math.random() * REQUEST_TYPES.length)];
      chosen.activeRequest = { ...req };
      updateHud();
    }
  }

  function chooseNextBehavior(res) {
    if (res.roomId === 'ground_reception') {
      const minX = WORLD.buildingX + 42;
      const maxX = WORLD.buildingX + WORLD.roomW * 2 - 42;
      if (Math.random() < 0.65) {
        res.targetX = minX + Math.random() * (maxX - minX);
        res.pendingAction = { state: 'idle', duration: 2.5 + Math.random() * 3 };
        res.state = 'walking';
      } else {
        res.state = 'idle';
        res.stateTimer = 3 + Math.random() * 2.5;
      }
      return;
    }

    if (res.roomId === 'ground_cafe') {
      const minX = WORLD.shaftX + WORLD.shaftW + 46;
      const maxX = WORLD.buildingX + WORLD.buildingW - 46;
      if (Math.random() < 0.65) {
        res.targetX = minX + Math.random() * (maxX - minX);
        res.pendingAction = { state: 'idle', duration: 2.5 + Math.random() * 3 };
        res.state = 'walking';
      } else {
        res.state = 'idle';
        res.stateTimer = 3 + Math.random() * 2.5;
      }
      return;
    }

    const apt = apartments.find(a => a.id === res.roomId);
    const room = gameState.rooms[res.roomId];
    if (!apt || !room) {
      res.state = 'idle';
      res.stateTimer = 3;
      return;
    }

    const actions = [];
    const bedSlot = apt.slots.find(s => s.key === 'bed');
    const deskSlot = apt.slots.find(s => s.key === 'desk');
    const sofaSlot = apt.slots.find(s => s.key === 'sofa');

    if (bedSlot && (room.furniture.bed || 0) >= 1) {
      actions.push({ type: 'sleeping', x: bedSlot.x + bedSlot.w / 2, facing: 1, dur: 5.5 + Math.random() * 4 });
    }
    if (deskSlot && (room.furniture.desk || 0) >= 1) {
      actions.push({ type: 'studying', x: deskSlot.x + deskSlot.w / 2, facing: 1, dur: 5 + Math.random() * 4 });
    }
    if (sofaSlot && (room.furniture.sofa || 0) >= 1) {
      actions.push({ type: 'sitting', x: sofaSlot.x + sofaSlot.w / 2, facing: -1, dur: 4.5 + Math.random() * 4 });
    }
    if (apt.balconyW > 0) {
      actions.push({ type: 'watering', x: apt.balconyX + apt.balconyW * 0.45, facing: 1, dur: 4 + Math.random() * 2.6 });
    }

    if (actions.length > 0 && Math.random() < 0.72) {
      const act = actions[Math.floor(Math.random() * actions.length)];
      res.targetX = act.x;
      res.pendingAction = { state: act.type, duration: act.dur, facing: act.facing };
      res.state = 'walking';
      return;
    }

    const walkMin = apt.x + 26;
    const walkMax = apt.x + apt.w - apt.balconyW - 26;
    res.targetX = walkMin + Math.random() * Math.max(20, walkMax - walkMin);
    res.pendingAction = { state: 'idle', duration: 2 + Math.random() * 2.5 };
    res.state = 'walking';
  }

  function updateResidents(dt) {
    maybeSpawnResidentRequest(dt);
    residents.forEach(res => {
      res.blinkTimer -= dt;
      if (res.blinkTimer <= 0) {
        res.isBlinking = !res.isBlinking;
        res.blinkTimer = res.isBlinking ? 0.13 : 2.2 + Math.random() * 3.2;
      }

      if (res.bubble) {
        res.bubble.age += dt;
        if (res.bubble.age >= res.bubble.duration) res.bubble = null;
      } else if (res.state !== 'sleeping' && !res.activeRequest) {
        res.bubbleCooldown -= dt;
        if (res.bubbleCooldown <= 0) {
          const mood = res.state === 'studying' ? 'book' : res.state === 'watering' ? 'flower' : EMOTIONS[Math.floor(Math.random() * EMOTIONS.length)];
          triggerBubble(res, mood, 3.0);
          res.bubbleCooldown = 6 + Math.random() * 8;
        }
      }

      if (res.state === 'watering') {
        res.waterTimer -= dt;
        if (res.waterTimer <= 0) {
          res.waterTimer = 0.28;
          spawnWaterDrop(res.x + res.facing * 14, res.y - 26);
        }
      }

      if (res.state === 'walking') {
        const dx = res.targetX - res.x;
        const step = res.speed * dt;
        if (Math.abs(dx) > 0.5) res.facing = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) <= step) {
          res.x = res.targetX;
          const next = res.pendingAction || { state: 'idle', duration: 2.5 };
          res.state = next.state;
          res.stateTimer = next.duration;
          if (next.facing) res.facing = next.facing;
          res.pendingAction = null;
        } else {
          res.x += Math.sign(dx) * step;
          res.walkPhase += dt * 11;
        }
      } else {
        res.idlePhase += dt * 3.0;
        res.stateTimer -= dt;
        if (res.stateTimer <= 0) chooseNextBehavior(res);
      }
    });
  }

  // ---------------- TIỀN THUÊ NHÀ & THU XU ----------------
  function updateRentTimers(dt) {
    let changed = false;
    apartments.forEach(apt => {
      const r = gameState.rooms[apt.id];
      if (!r || !r.unlocked || !r.occupied) return;

      r.rentTimer += dt;
      if (r.rentTimer >= RENT_CYCLE_SEC) {
        r.rentTimer -= RENT_CYCLE_SEC;
        const rent = getRoomRentPerCycle(apt.id);
        r.pendingCoins = Math.min(rent * 8, (r.pendingCoins || 0) + rent);
        changed = true;
      }
    });

    if (changed) {
      saveGameState();
      updateSelectionBar();
    }
  }

  function collectRoomRent(roomId, multiplier = 1) {
    const apt = apartments.find(a => a.id === roomId);
    const r = gameState.rooms[roomId];
    if (!apt || !r || !r.occupied) {
      showToast('Hãy chọn một căn hộ đã có cư dân thuê để thu xu nhé!');
      return 0;
    }

    const baseAmount = Math.floor(r.pendingCoins || 0);
    const amount = baseAmount > 0 ? baseAmount * multiplier : Math.round(getRoomRentPerCycle(roomId) * 0.6 * multiplier);
    r.pendingCoins = 0;
    gameState.coins += amount;
    if (multiplier > 1) {
      gameState.reputation += 2;
      r.satisfactionBonus = Math.min(14, (r.satisfactionBonus || 0) + 2);
    }

    saveGameState();
    updateHud();
    spawnFloatingCoin(apt.x + apt.w / 2, apt.y + 42, multiplier > 1 ? `✨ x2 +${amount} xu` : `🪙 +${amount} xu`);
    spawnSparkles(apt.x + apt.w / 2, apt.fy - 45, multiplier > 1 ? 26 : 14);

    const tenant = residents.find(res => res.roomId === apt.id);
    if (tenant && tenant.state !== 'sleeping') triggerBubble(tenant, 'heart', 3.4);
    return amount;
  }

  function collectAllRent() {
    let total = 0;
    let count = 0;
    apartments.forEach(apt => {
      const r = gameState.rooms[apt.id];
      if (r && r.unlocked && r.occupied && Math.floor(r.pendingCoins || 0) > 0) {
        const amt = Math.floor(r.pendingCoins);
        r.pendingCoins = 0;
        gameState.coins += amt;
        total += amt;
        count++;
        spawnFloatingCoin(apt.x + apt.w / 2, apt.y + 40, amt);
        spawnSparkles(apt.x + apt.w / 2, apt.fy - 42, 10);
      }
    });

    if (total > 0) {
      saveGameState();
      updateHud();
      showToast(`✨ Đã thu tổng cộng ${total} xu từ ${count} căn hộ!`);
    } else {
      showToast('Hiện chưa có tiền thuê chờ thu — đợi cư dân tích xu nhé!');
    }
  }

  // ---------------- HỆ THỐNG THI ĐẶC BIỆT (THĂNG CẤP 3 CÂU / SIÊU KHÓ 0 SAI 1/4 / THU X2 CLOZE) ----------------
  const examState = {
    open: false,
    type: 'promotion', // 'promotion' | 'hardcore' | 'cloze_x2'
    title: '',
    badge: '',
    total: 3,
    index: 0,
    words: [],
    timeLimit: 0, // 0 = không giới hạn, 12 = 12 giây
    timeLeft: 0,
    timerId: null,
    hintCount: 0,
    feedback: '',
    failed: false,
    onSuccess: null
  };

  function normalizeText(s = '') {
    return String(s).trim().toLowerCase().replace(/[.,!?;:'"()]/g, '').replace(/\s+/g, ' ');
  }

  function escapeRegex(s = '') {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function buildWordRegex(word) {
    const clean = String(word || '').trim();
    if (!clean) return null;
    if (/^[a-zA-Z]+$/.test(clean)) {
      const stemY = clean.endsWith('y') ? `${escapeRegex(clean.slice(0, -1))}(?:y|ies|ied)` : null;
      const stemE = clean.endsWith('e') ? `${escapeRegex(clean.slice(0, -1))}(?:e|es|ed|ing)` : null;
      const pattern = stemY || stemE || `${escapeRegex(clean)}(?:s|es|ed|ing)?`;
      return new RegExp(`\\b(${pattern})\\b`, 'i');
    }
    return new RegExp(`(${escapeRegex(clean)})`, 'i');
  }

  function maskExampleForCloze(wordObj) {
    if (!wordObj?.example) return null;
    const regex = buildWordRegex(wordObj.word);
    if (!regex) return null;
    const match = wordObj.example.match(regex);
    if (!match) return null;
    return {
      masked: wordObj.example.replace(regex, '________'),
      matchedToken: match[0]
    };
  }

  function pickExamWords(count, preferExample = false) {
    const all = [...(window.SRSApp?.getWords?.() || [])];
    if (!all.length) return [];
    const now = Date.now();
    // Ưu tiên từ đến hạn, rồi từ có ví dụ nếu cần
    all.sort((a, b) => {
      const aEx = preferExample && maskExampleForCloze(a) ? 0 : 1;
      const bEx = preferExample && maskExampleForCloze(b) ? 0 : 1;
      if (aEx !== bEx) return aEx - bEx;
      const aDue = (a.nextReview || 0) <= now ? 0 : 1;
      const bDue = (b.nextReview || 0) <= now ? 0 : 1;
      if (aDue !== bDue) return aDue - bDue;
      return (a.level || 0) - (b.level || 0);
    });

    const picked = [];
    for (let i = 0; i < count; i++) {
      picked.push({ ...all[i % all.length] });
    }
    return picked;
  }

  function stopExamTimer() {
    if (examState.timerId) {
      clearInterval(examState.timerId);
      examState.timerId = null;
    }
  }

  function startSpecialExam({ type, title, badge, total, timeLimit = 0, preferExample = false, onSuccess }) {
    const words = pickExamWords(total, preferExample);
    if (!words.length) {
      showToast('Kho từ đang trống — hãy thêm từ vựng trước nhé!');
      return;
    }

    stopExamTimer();
    examState.open = true;
    examState.type = type;
    examState.title = title;
    examState.badge = badge;
    examState.total = total;
    examState.index = 0;
    examState.words = words;
    examState.timeLimit = timeLimit;
    examState.timeLeft = timeLimit;
    examState.hintCount = 0;
    examState.feedback = '';
    examState.failed = false;
    examState.onSuccess = onSuccess;

    dom.examModal?.classList.remove('hidden');
    loadExamQuestion();
  }

  function closeSpecialExam() {
    stopExamTimer();
    examState.open = false;
    dom.examModal?.classList.add('hidden');
  }

  function loadExamQuestion() {
    stopExamTimer();
    examState.hintCount = 0;
    examState.feedback = '';
    examState.timeLeft = examState.timeLimit;
    renderSpecialExam();

    const w = examState.words[examState.index];
    if (w && examState.type !== 'cloze_x2') {
      window.SRSApp?.speak?.(w.word, 1.0);
    }

    if (examState.timeLimit > 0 && !examState.failed) {
      examState.timerId = setInterval(() => {
        examState.timeLeft = Math.max(0, +(examState.timeLeft - 0.1).toFixed(1));
        const fill = document.getElementById('examTimerFill');
        const txt = document.getElementById('examTimerText');
        if (fill) {
          const pct = (examState.timeLeft / examState.timeLimit) * 100;
          fill.style.width = `${pct}%`;
          fill.classList.toggle('is-danger', examState.timeLeft <= 4);
        }
        if (txt) txt.textContent = `⏱️ ${examState.timeLeft.toFixed(1)}s`;

        if (examState.timeLeft <= 0) {
          stopExamTimer();
          failHardcoreExam('Hết 12 giây mất rồi! Thi Siêu Khó yêu cầu 0 sai và đúng giờ.');
        }
      }, 100);
    }
  }

  function failHardcoreExam(reason) {
    stopExamTimer();
    examState.failed = true;
    examState.feedback = reason;
    renderSpecialExam();
  }

  function submitExamAnswer(rawVal) {
    if (!examState.open || examState.failed) return;
    const w = examState.words[examState.index];
    if (!w) return;
    const guess = normalizeText(rawVal);
    if (!guess) return;

    const cloze = maskExampleForCloze(w);
    const valid = [normalizeText(w.word)];
    if (cloze?.matchedToken) valid.push(normalizeText(cloze.matchedToken));

    if (!valid.includes(guess)) {
      if (examState.type === 'hardcore') {
        failHardcoreExam(`Sai mất rồi! Đáp án đúng là "${w.word}" (${w.meaning}).`);
        return;
      }
      examState.feedback = 'Chưa chính xác! Nhấn Gợi ý hoặc nghe lại (M) rồi thử lại nhé.';
      renderSpecialExam({ preserveInput: true, shake: true });
      return;
    }

    // Đúng câu hiện tại -> cập nhật SRS
    window.SRSApp?.rateWordById?.(w.id, examState.hintCount > 0 ? 3 : 4);
    examState.index++;

    if (examState.index >= examState.total) {
      const cb = examState.onSuccess;
      closeSpecialExam();
      if (typeof cb === 'function') cb();
    } else {
      loadExamQuestion();
    }
  }

  function renderSpecialExam({ preserveInput = false, shake = false } = {}) {
    if (!examState.open || !dom.examModalBody) return;
    const w = examState.words[examState.index];

    if (dom.examModeBadge) {
      dom.examModeBadge.textContent = examState.badge;
      dom.examModeBadge.className = `pill-tag ${examState.type === 'hardcore' ? 'pill-peach' : examState.type === 'cloze_x2' ? 'pill-sage' : 'pill-butter'}`;
    }
    if (dom.examProgressBadge) {
      dom.examProgressBadge.textContent = examState.type === 'hardcore'
        ? `0 Sai (${Math.min(examState.index + 1, examState.total)}/${examState.total})`
        : `Câu ${Math.min(examState.index + 1, examState.total)}/${examState.total}`;
    }
    if (dom.examModalTitle) dom.examModalTitle.textContent = examState.title;

    if (examState.failed) {
      dom.examModalBody.innerHTML = `
        <div class="challenge-prompt-card" style="background:#FADADD;">
          <div style="font-size:2rem;">💥</div>
          <div class="challenge-meaning-big">Chưa vượt qua Thi Siêu Khó!</div>
          <p class="challenge-cloze-vi" style="color:#5C4B43;">${escapeHtml(examState.feedback)}</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" id="btnExamGiveUp" type="button">Đóng (Esc)</button>
          <button class="btn btn-sage" id="btnExamRetry" type="button">🔄 Thử lại từ đầu</button>
        </div>
      `;
      document.getElementById('btnExamGiveUp')?.addEventListener('click', closeSpecialExam);
      document.getElementById('btnExamRetry')?.addEventListener('click', () => {
        startSpecialExam({
          type: examState.type,
          title: examState.title,
          badge: examState.badge,
          total: examState.total,
          timeLimit: examState.timeLimit,
          onSuccess: examState.onSuccess
        });
      });
      return;
    }

    const prevVal = preserveInput ? document.getElementById('examAnswerInput')?.value || '' : '';
    const cloze = maskExampleForCloze(w);
    const showCloze = (examState.type === 'cloze_x2' || examState.index % 2 === 1) && cloze;

    const timerHtml =
      examState.timeLimit > 0
        ? `
          <div class="exam-meta-row">
            <span>🔥 Chế độ 0 Sai — Sai 1 câu phải thi lại!</span>
            <span id="examTimerText">⏱️ ${examState.timeLeft.toFixed(1)}s</span>
          </div>
          <div class="exam-timer-bar">
            <div class="exam-timer-fill ${examState.timeLeft <= 4 ? 'is-danger' : ''}" id="examTimerFill" style="width:${(examState.timeLeft / examState.timeLimit) * 100}%"></div>
          </div>
        `
        : '';

    const promptHtml = showCloze
      ? `
        <div class="challenge-prompt-card">
          <p class="challenge-instruction">Điền từ tiếng Anh còn thiếu vào câu ví dụ:</p>
          <div class="challenge-cloze-sentence">${escapeHtml(cloze.masked).replace('________', '<span class="cloze-blank">________</span>')}</div>
          <div class="challenge-cloze-vi">${escapeHtml(w.exampleVi || w.meaning)}</div>
          ${w.phonetic ? `<div class="challenge-ipa-pill">${escapeHtml(w.phonetic)}</div>` : ''}
        </div>
      `
      : `
        <div class="challenge-prompt-card">
          <p class="challenge-instruction">Gõ từ tiếng Anh tương ứng với nghĩa sau:</p>
          <div class="challenge-meaning-prompt">
            <span class="pill-tag pill-lavender">${escapeHtml(w.pos || '(n)')}</span>
            <span class="challenge-meaning-big">${escapeHtml(w.meaning)}</span>
          </div>
          ${w.phonetic ? `<div class="challenge-ipa-pill">${escapeHtml(w.phonetic)}</div>` : ''}
        </div>
      `;

    const hintChars = Array.from(w.word)
      .map((ch, i) => (ch === ' ' ? '  ' : i < examState.hintCount ? ch : '_'))
      .join(' ');
    const hintHtml =
      examState.hintCount > 0
        ? `<div class="challenge-hint-strip">💡 Gợi ý: <code>${escapeHtml(hintChars)}</code></div>`
        : '';

    dom.examModalBody.innerHTML = `
      ${timerHtml}
      ${promptHtml}
      ${hintHtml}
      <form class="challenge-input-form" id="examAnswerForm" autocomplete="off">
        <input
          type="text"
          id="examAnswerInput"
          class="input-field challenge-input ${shake ? 'is-shake' : ''}"
          placeholder="Gõ đáp án rồi nhấn Enter..."
          autocomplete="off"
          spellcheck="false"
          value="${escapeHtml(prevVal)}"
        />
        <button class="btn btn-sage" type="submit">
          <span>Gửi</span>
          <span class="key-badge">Enter</span>
        </button>
      </form>
      <div class="challenge-feedback">${escapeHtml(examState.feedback)}</div>
      <div class="challenge-tools-row">
        ${
          examState.type !== 'hardcore'
            ? `<button class="action-btn pill-butter" id="btnExamHint" type="button"><span>💡 Gợi ý</span></button>`
            : ''
        }
        <button class="action-btn pill-lavender" id="btnExamSpeak" type="button">
          <span>🔊 Nghe</span>
          <span class="key-badge">M</span>
        </button>
        <button class="action-btn pill-peach" id="btnExamCancel" type="button">
          <span>Đóng</span>
          <span class="key-badge">Esc</span>
        </button>
      </div>
    `;

    const inputEl = document.getElementById('examAnswerInput');
    if (inputEl) {
      inputEl.focus();
      inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
    }

    document.getElementById('examAnswerForm')?.addEventListener('submit', e => {
      e.preventDefault();
      submitExamAnswer(inputEl?.value || '');
    });
    document.getElementById('btnExamSpeak')?.addEventListener('click', () => window.SRSApp?.speak?.(w.word, 1.0));
    document.getElementById('btnExamCancel')?.addEventListener('click', closeSpecialExam);
    document.getElementById('btnExamHint')?.addEventListener('click', () => {
      if (examState.hintCount < w.word.length) {
        examState.hintCount++;
        renderSpecialExam({ preserveInput: true });
      }
    });
  }

  // ---------------- MODAL [2] LỘ TRÌNH CẤP ĐỘ & THĂNG CẤP ----------------
  function openLevelRoadmapModal() {
    if (!dom.levelModal) return;
    renderLevelRoadmapModal();
    dom.levelModal.classList.remove('hidden');
  }

  function closeLevelRoadmapModal() {
    dom.levelModal?.classList.add('hidden');
  }

  function renderLevelRoadmapModal() {
    if (!dom.levelModalBody) return;
    const cur = getCurrentRoadmapInfo();
    const check = checkLevelUpEligibility();
    const next = check.next;

    let heroHtml = '';
    if (!next) {
      heroHtml = `
        <div class="level-hero-card" style="background:#EDF6EA;">
          <div class="level-hero-top">
            <div class="level-hero-title">👑 ${escapeHtml(cur.name)} — Cấp Tối Đa (Lv.10 • ${gameState.floorsCount} Tầng)</div>
            <span class="pill-tag pill-sage">Hoàn thành</span>
          </div>
          <p class="muted-text">Chúc mừng bạn đã xây dựng thành công Đại Đô Thị Pastel 6 tầng hoàn chỉnh!</p>
        </div>
      `;
    } else {
      const willBuildFloor = next.floors > gameState.floorsCount;
      heroHtml = `
        <div class="level-hero-card">
          <div class="level-hero-top">
            <div>
              <div class="level-hero-title">Mục tiêu kế tiếp: Lv.${next.level} ${escapeHtml(next.name)} (${next.floors} Tầng)</div>
              <div class="roadmap-item-meta">${escapeHtml(next.rewardDesc)}</div>
            </div>
            <span class="pill-tag ${willBuildFloor ? 'pill-peach' : 'pill-butter'}">
              ${willBuildFloor ? `🏗️ Mở thêm Tầng T${next.floors}` : '✨ Thăng cấp tòa nhà'}
            </span>
          </div>

          <div class="req-grid">
            <div class="req-box ${check.coinsOk ? 'is-met' : 'is-unmet'}">
              <span class="req-label">(1) Xu xây dựng</span>
              <span class="req-val">🪙 ${Math.floor(gameState.coins)} / ${next.cost}</span>
            </div>
            <div class="req-box ${check.satOk ? 'is-met' : 'is-unmet'}">
              <span class="req-label">(2) Hài lòng cư dân</span>
              <span class="req-val">😊 ${check.sat}% / ${next.minSat}%</span>
            </div>
            <div class="req-box ${check.srsOk ? 'is-met' : 'is-unmet'}">
              <span class="req-label">(3) Từ SRS Cấp 2+</span>
              <span class="req-val">📚 ${check.srsLv2} / ${next.minSrsLv2} từ</span>
            </div>
          </div>

          <div class="modal-footer" style="margin-top:2px;">
            <span class="muted-text">Thi Thăng Cấp gồm 3 câu từ vựng liên tiếp</span>
            <button class="btn btn-sage" id="btnStartPromotionExam" type="button" ${check.eligible ? '' : 'disabled'}>
              ${check.eligible ? (willBuildFloor ? `🎓 Thi Thăng Cấp & Xây Tầng T${next.floors}` : `🎓 Thi Thăng Cấp Lv.${next.level}`) : 'Chưa đủ 3 điều kiện'}
            </button>
          </div>
        </div>
      `;
    }

    const roadmapItems = BUILDING_ROADMAP.map(item => {
      const isDone = item.level < gameState.buildingLevel;
      const isCur = item.level === gameState.buildingLevel;
      const cls = isCur ? 'is-current' : isDone ? 'is-done' : '';
      const status = isCur ? 'Đang ở cấp này' : isDone ? '✓ Đã đạt' : `🪙 ${item.cost} • ♥${item.minSat}% • SRS2+ ${item.minSrsLv2}`;
      return `
        <div class="roadmap-item ${cls}">
          <div class="roadmap-item-head">
            <span>Lv.${item.level} ${escapeHtml(item.name)}</span>
            <span class="pill-tag pill-lavender">${item.floors}T</span>
          </div>
          <div class="roadmap-item-meta">${escapeHtml(item.rewardDesc)}</div>
          <div class="roadmap-item-meta" style="color:#5C4B43;">${status}</div>
        </div>
      `;
    }).join('');

    dom.levelModalBody.innerHTML = `
      ${heroHtml}
      <div class="roadmap-list">${roadmapItems}</div>
    `;

    document.getElementById('btnStartPromotionExam')?.addEventListener('click', () => {
      const latest = checkLevelUpEligibility();
      if (!latest.eligible || !latest.next) return;
      const target = latest.next;
      closeLevelRoadmapModal();
      startSpecialExam({
        type: 'promotion',
        title: `Thi Thăng Cấp Lv.${target.level} • ${target.name}`,
        badge: '🎓 Thi Thăng Cấp (3 câu)',
        total: 3,
        timeLimit: 0,
        onSuccess: () => completeBuildingPromotion(target)
      });
    });
  }

  function completeBuildingPromotion(target) {
    gameState.coins = Math.max(0, gameState.coins - target.cost);
    gameState.buildingLevel = target.level;
    gameState.reputation += 15;

    const grewNewFloor = target.floors > gameState.floorsCount;
    if (grewNewFloor) {
      gameState.floorsCount = target.floors;
      ensureFloorRoomsExist(target.floors);
      const firstNewRoom = `${target.floors}01`;
      gameState.rooms[firstNewRoom].unlocked = true;
      gameState.selectedRoomId = firstNewRoom;
    }

    rebuildApartmentsLayout();
    syncResidentsWithState();
    saveGameState();
    renderFloorRail();
    updateHud();

    if (grewNewFloor) {
      focusFloor(target.floors);
      spawnFireworks(WORLD.width / 2, getFloorBottomY(target.floors) - WORLD.floorH / 2);
      showToast(`🎆 Thăng cấp Lv.${target.level}! Đã xây xong Tầng T${target.floors} (${target.name})!`);
    } else {
      spawnFireworks(camera.x, camera.y - 30);
      showToast(`🎆 Chúc mừng thăng cấp Lv.${target.level} — ${target.name}!`);
    }
  }

  // ---------------- MODAL [4] NỘI THẤT PHÒNG + XEM TRƯỚC ÁNH SÁNG ----------------
  let furnModalRoomId = '101';
  let previewLighting = 'morning'; // 'morning' | 'afternoon' | 'night'

  function openRoomFurnitureModal(roomId) {
    const apt = apartments.find(a => a.id === roomId) || apartments[0];
    if (!apt) return;
    const r = gameState.rooms[apt.id];
    if (!r?.unlocked) {
      openRoomActionModal({ type: 'unlock', apt });
      return;
    }

    furnModalRoomId = apt.id;
    gameState.selectedRoomId = apt.id;
    updateSelectionBar();
    renderRoomFurnitureModal();
    dom.furnModal?.classList.remove('hidden');
  }

  function closeRoomFurnitureModal() {
    dom.furnModal?.classList.add('hidden');
  }

  function renderFurniturePreviewCanvas() {
    const pCanvas = dom.furnPreviewCanvas;
    if (!pCanvas) return;
    const pCtx = pCanvas.getContext('2d');
    const w = pCanvas.width;
    const h = pCanvas.height;
    const apt = apartments.find(a => a.id === furnModalRoomId);
    const r = apt ? gameState.rooms[apt.id] : null;
    if (!apt || !r) return;

    pCtx.clearRect(0, 0, w, h);

    // Màu tường & bầu không khí theo ánh sáng Sáng / Chiều / Tối
    const bgMap = {
      morning: { wall: apt.wallColor, sky: '#E3F3F5', tint: 'rgba(255, 250, 232, 0.14)', lampAlpha: 0.15 },
      afternoon: { wall: '#FCEAD8', sky: '#F9CFA8', tint: 'rgba(248, 179, 114, 0.22)', lampAlpha: 0.35 },
      night: { wall: '#CFC4D8', sky: '#5D567A', tint: 'rgba(58, 49, 88, 0.34)', lampAlpha: 0.65 }
    };
    const mood = bgMap[previewLighting] || bgMap.morning;

    pCtx.fillStyle = mood.wall;
    pCtx.fillRect(0, 0, w, h);
    pCtx.fillStyle = apt.wainscot;
    pCtx.fillRect(0, h - 54, w, 40);
    pCtx.fillStyle = PALETTE.woodLight;
    pCtx.fillRect(0, h - 14, w, 14);
    pCtx.strokeStyle = PALETTE.choco;
    pCtx.lineWidth = 2;
    pCtx.beginPath();
    pCtx.moveTo(0, h - 14);
    pCtx.lineTo(w, h - 14);
    pCtx.stroke();

    // Cửa sổ phản chiếu bầu trời Sáng / Chiều / Tối
    pCtx.fillStyle = mood.sky;
    pCtx.strokeStyle = PALETTE.choco;
    pCtx.lineWidth = 2;
    pCtx.fillRect(w / 2 - 58, 22, 116, 62);
    pCtx.strokeRect(w / 2 - 58, 22, 116, 62);
    if (previewLighting === 'night') {
      pCtx.fillStyle = '#FCE694';
      pCtx.beginPath();
      pCtx.arc(w / 2 + 22, 42, 9, 0, Math.PI * 2);
      pCtx.fill();
    } else if (previewLighting === 'afternoon') {
      pCtx.fillStyle = '#F7A97E';
      pCtx.beginPath();
      pCtx.arc(w / 2 - 20, 62, 14, Math.PI, 0);
      pCtx.fill();
    } else {
      pCtx.fillStyle = '#FFFDF9';
      pCtx.beginPath();
      pCtx.arc(w / 2 - 18, 42, 10, 0, Math.PI * 2);
      pCtx.fill();
    }

    // Vẽ minh họa 6 món nội thất đang có trong phòng
    const items = [
      { key: 'bed', x: 36, icon: '🛏️', color: PALETTE.peach },
      { key: 'desk', x: 150, icon: '💻', color: PALETTE.butter },
      { key: 'sofa', x: 266, icon: '🛋️', color: PALETTE.sage },
      { key: 'lamp', x: 382, icon: '🪴', color: PALETTE.mint },
      { key: 'wardrobe', x: 494, icon: '🚪', color: PALETTE.woodLight },
      { key: 'bookshelf', x: 604, icon: '📚', color: PALETTE.lavender }
    ];

    items.forEach(it => {
      const lv = r.furniture[it.key] || 0;
      const boxY = h - 70;
      pCtx.save();
      pCtx.globalAlpha = lv > 0 ? 1 : 0.35;
      pCtx.fillStyle = lv > 0 ? it.color : '#FFFDF9';
      pCtx.strokeStyle = PALETTE.choco;
      pCtx.lineWidth = lv > 0 ? 1.8 : 1.2;
      if (lv === 0) pCtx.setLineDash([4, 4]);
      pCtx.beginPath();
      pCtx.roundRect(it.x, boxY, 82, 54, 12);
      pCtx.fill();
      pCtx.stroke();
      pCtx.setLineDash([]);

      pCtx.font = '24px sans-serif';
      pCtx.textAlign = 'center';
      pCtx.textBaseline = 'middle';
      pCtx.fillText(it.icon, it.x + 41, boxY + 23);

      pCtx.fillStyle = PALETTE.choco;
      pCtx.font = '800 11px Nunito, sans-serif';
      pCtx.fillText(lv > 0 ? `Lv.${lv}` : 'Trống', it.x + 41, boxY + 44);
      pCtx.restore();
    });

    // Ánh đèn ấm tỏa xuống (rõ nhất vào buổi Tối)
    pCtx.fillStyle = `rgba(255, 232, 165, ${mood.lampAlpha})`;
    pCtx.beginPath();
    pCtx.moveTo(w / 2 - 20, 0);
    pCtx.lineTo(w / 2 + 20, 0);
    pCtx.lineTo(w / 2 + 165, h);
    pCtx.lineTo(w / 2 - 165, h);
    pCtx.closePath();
    pCtx.fill();

    // Lớp màu không khí
    pCtx.fillStyle = mood.tint;
    pCtx.fillRect(0, 0, w, h);
  }

  function renderRoomFurnitureModal() {
    const apt = apartments.find(a => a.id === furnModalRoomId);
    const r = apt ? gameState.rooms[apt.id] : null;
    if (!apt || !r || !dom.furnGridList) return;

    const totalLv = getRoomFurnitureTotalLevels(apt.id);
    if (dom.furnModalBadge) dom.furnModalBadge.textContent = `${apt.code} • ${apt.tierName}`;
    if (dom.furnModalTitle) dom.furnModalTitle.textContent = `🛋️ Nội Thất ${apt.code}`;
    if (dom.furnRentBonusSummary) {
      dom.furnRentBonusSummary.textContent = `Tổng thưởng nội thất: +${totalLv * 5}% Tiền thuê (🪙 ${getRoomRentPerCycle(apt.id)} xu/lượt)`;
    }

    dom.lightingToggleGroup?.querySelectorAll('.light-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.light === previewLighting);
    });
    renderFurniturePreviewCanvas();

    dom.furnGridList.innerHTML = FURNITURE_KEYS.map(key => {
      const meta = FURNITURE_META[key];
      const lv = r.furniture[key] || 0;
      const isMax = lv >= MAX_FURNITURE_LEVEL;
      return `
        <div class="furn-card">
          <div class="furn-card-left">
            <div class="furn-icon-box">${meta.icon}</div>
            <div class="furn-info">
              <div class="furn-title">${meta.name} <span class="pill-tag pill-butter" style="font-size:0.7rem; padding:1px 7px;">Lv.${lv}/${MAX_FURNITURE_LEVEL}</span></div>
              <div class="furn-stat">+${lv * 5}% Tiền thuê ${isMax ? '(Tối đa)' : '• +5% mỗi cấp'}</div>
            </div>
          </div>
          <button
            class="btn btn-sm ${isMax ? 'btn-ghost' : 'btn-sage'}"
            type="button"
            data-upgrade-furn="${key}"
            ${isMax ? 'disabled' : ''}
          >
            ${isMax ? '✓ Max' : lv === 0 ? 'Lắp (1 từ)' : `Nâng Lv.${lv + 1}`}
          </button>
        </div>
      `;
    }).join('');

    dom.furnGridList.querySelectorAll('[data-upgrade-furn]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.upgradeFurn;
        upgradeFurnitureWithDueWord(apt, key);
      });
    });
  }

  function upgradeFurnitureWithDueWord(apt, furnKey) {
    const r = gameState.rooms[apt.id];
    const curLv = r?.furniture?.[furnKey] || 0;
    if (curLv >= MAX_FURNITURE_LEVEL) return;

    const meta = FURNITURE_META[furnKey];
    const nextLv = curLv + 1;
    const duePick = window.SRSApp?.getChallengeWord?.();

    const applyUpgrade = () => {
      r.furniture[furnKey] = nextLv;
      r.satisfactionBonus = Math.min(14, (r.satisfactionBonus || 0) + 2);
      gameState.reputation += 3;
      saveGameState();
      updateHud();
      spawnSparkles(apt.x + apt.w / 2, apt.fy - 44, 24);
      const tenant = residents.find(res => res.roomId === apt.id);
      if (tenant && tenant.state !== 'sleeping') triggerBubble(tenant, 'heart', 3.6);
      showToast(`✨ Đã nâng ${meta.name} lên Lv.${nextLv} (+5% Tiền thuê) cho ${apt.code}!`);
      if (!dom.furnModal?.classList.contains('hidden')) {
        renderRoomFurnitureModal();
      }
    };

    if (window.SRSApp?.openChallenge) {
      window.SRSApp.openChallenge({
        title: `${meta.icon} ${curLv === 0 ? 'Lắp' : 'Nâng'} ${meta.name} → Lv.${nextLv}`,
        badge: `${apt.code} • +5% Tiền thuê`,
        rewardText: `Xác nhận nâng Lv.${nextLv}`,
        continuous: false,
        word: duePick?.word || null,
        onSuccess: applyUpgrade
      });
    } else {
      applyUpgrade();
    }
  }

  // ---------------- MODAL [5] TIỆN ÍCH TẦNG TRỆT (THI SIÊU KHÓ 0 SAI 1/4) ----------------
  function openAmenitiesModal() {
    if (!dom.amenitiesModal) return;
    renderAmenitiesModal();
    dom.amenitiesModal.classList.remove('hidden');
  }

  function closeAmenitiesModal() {
    dom.amenitiesModal?.classList.add('hidden');
  }

  function renderAmenitiesModal() {
    if (!dom.amenitiesGridList) return;
    dom.amenitiesGridList.innerHTML = AMENITY_META.map(a => {
      const lv = gameState.amenities[a.id] || 0;
      const isMax = lv >= MAX_AMENITY_LEVEL;
      return `
        <div class="amenity-card">
          <div>
            <div class="amenity-head">
              <div class="amenity-name">${a.icon} ${a.name}</div>
              <span class="pill-tag ${a.pill}">Lv.${lv}/${MAX_AMENITY_LEVEL}</span>
            </div>
            <p class="amenity-desc" style="margin-top:6px;">${a.desc}</p>
          </div>
          <button
            class="btn btn-sm ${isMax ? 'btn-ghost' : 'btn-peach'}"
            type="button"
            data-upgrade-amenity="${a.id}"
            ${isMax ? 'disabled' : ''}
          >
            ${isMax ? '✓ Đã đạt tối đa' : `🔥 Thi Siêu Khó 0 Sai (1/4) → Lv.${lv + 1}`}
          </button>
        </div>
      `;
    }).join('');

    dom.amenitiesGridList.querySelectorAll('[data-upgrade-amenity]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.upgradeAmenity;
        const meta = AMENITY_META.find(m => m.id === id);
        if (!meta) return;
        const curLv = gameState.amenities[id] || 0;
        if (curLv >= MAX_AMENITY_LEVEL) return;

        closeAmenitiesModal();
        startSpecialExam({
          type: 'hardcore',
          title: `Nâng ${meta.name} → Lv.${curLv + 1}`,
          badge: '🔥 Thi Siêu Khó 0 Sai',
          total: 4,
          timeLimit: 12,
          onSuccess: () => {
            gameState.amenities[id] = curLv + 1;
            gameState.reputation += 10;
            saveGameState();
            updateHud();
            focusFloor(0);
            spawnFireworks(WORLD.width / 2, WORLD.groundY - 90);
            showToast(`🏆 Xuất sắc 4/4! ${meta.name} đã lên Lv.${curLv + 1}!`);
          }
        });
      });
    });
  }

  // ---------------- MODAL [8] YÊU CẦU CƯ DÂN (PHÍM TẮT 1–4) ----------------
  let activeRequestResident = null;

  function pickWeakestWord() {
    const words = window.SRSApp?.getWords?.() || [];
    if (!words.length) return null;
    const sorted = [...words].sort((a, b) => {
      if ((a.level || 0) !== (b.level || 0)) return (a.level || 0) - (b.level || 0);
      if ((a.easeFactor || 2.5) !== (b.easeFactor || 2.5)) return (a.easeFactor || 2.5) - (b.easeFactor || 2.5);
      return (a.nextReview || 0) - (b.nextReview || 0);
    });
    return sorted[0];
  }

  function openResidentRequestModal(res = null) {
    let target = res;
    if (!target) {
      target = residents.find(r => r.activeRequest);
    }
    if (!target) {
      // Nếu chưa có đơn nào đang hiện, tự tạo ngay 1 đơn cho cư dân đầu tiên để người chơi trải nghiệm
      const tenant = residents.find(r => !r.roomId.startsWith('ground_'));
      if (!tenant) {
        showToast('Hãy mời cư dân vào ở để nhận yêu cầu hàng ngày nhé!');
        return;
      }
      tenant.activeRequest = { ...REQUEST_TYPES[Math.floor(Math.random() * REQUEST_TYPES.length)] };
      target = tenant;
      updateHud();
    }

    activeRequestResident = target;
    renderResidentRequestModal();
    dom.requestModal?.classList.remove('hidden');
  }

  function closeResidentRequestModal() {
    activeRequestResident = null;
    dom.requestModal?.classList.add('hidden');
  }

  function renderResidentRequestModal() {
    if (!activeRequestResident || !activeRequestResident.activeRequest || !dom.requestCardBox) return;
    const res = activeRequestResident;
    const req = res.activeRequest;
    if (dom.requestRoomBadge) dom.requestRoomBadge.textContent = `P.${res.roomId} • ${res.name} (${res.role})`;
    dom.requestCardBox.innerHTML = `
      <div class="request-emoji">${req.icon}</div>
      <div class="request-title">${escapeHtml(req.title)}</div>
      <p class="request-quote">“${escapeHtml(req.quote)}”</p>
      <div style="display:flex; justify-content:center; gap:8px; margin-top:4px;">
        <span class="pill-tag pill-butter">🪙 +${req.rewardCoins} xu</span>
        <span class="pill-tag pill-peach">💗 +${req.rewardRep} danh tiếng</span>
        <span class="pill-tag pill-sage">😊 +4% hài lòng</span>
      </div>
    `;
  }

  function handleRequestAction(actionKey) {
    if (!activeRequestResident || !activeRequestResident.activeRequest) return;
    const res = activeRequestResident;
    const req = res.activeRequest;

    if (actionKey === 1) {
      // [1] Từ chối
      res.activeRequest = null;
      closeResidentRequestModal();
      updateHud();
      showToast(`Đã từ chối yêu cầu của ${res.name}.`);
    } else if (actionKey === 2) {
      // [2] Đổi yêu cầu
      const others = REQUEST_TYPES.filter(t => t.id !== req.id);
      res.activeRequest = { ...others[Math.floor(Math.random() * others.length)] };
      renderResidentRequestModal();
      showToast(`🔄 Đã đổi sang yêu cầu: ${res.activeRequest.title}`);
    } else if (actionKey === 3) {
      // [3] Giải 1 Từ Yếu & Hoàn Thành!
      const weakWord = pickWeakestWord();
      closeResidentRequestModal();
      const finishReq = () => {
        res.activeRequest = null;
        gameState.coins += req.rewardCoins;
        gameState.reputation += req.rewardRep;
        const room = gameState.rooms[res.roomId];
        if (room) room.satisfactionBonus = Math.min(16, (room.satisfactionBonus || 0) + 4);
        saveGameState();
        updateHud();
        triggerBubble(res, 'heart', 4.0);
        spawnSparkles(res.x, res.y - 34, 24);
        spawnFloatingCoin(res.x, res.y - 54, `✨ +${req.rewardCoins} xu`);
        showToast(`🎉 Hoàn thành "${req.title}" cho ${res.name}! (+${req.rewardCoins} xu)`);
      };

      if (window.SRSApp?.openChallenge) {
        window.SRSApp.openChallenge({
          title: `${req.icon} ${req.title} • ${res.name}`,
          badge: `Từ yếu nhất • P.${res.roomId}`,
          rewardText: `Hoàn thành (+${req.rewardCoins} xu)`,
          continuous: false,
          word: weakWord,
          onSuccess: finishReq
        });
      } else {
        finishReq();
      }
    } else if (actionKey === 4) {
      // [4] Về Căn Hộ
      const roomId = res.roomId;
      closeResidentRequestModal();
      focusRoom(roomId);
    }
  }

  // ---------------- MODAL [3] BẢNG TỔNG HỢP PHÒNG ----------------
  function openRoomsSummaryModal() {
    if (!dom.roomsModal) return;
    renderRoomsSummaryModal();
    dom.roomsModal.classList.remove('hidden');
  }

  function closeRoomsSummaryModal() {
    dom.roomsModal?.classList.add('hidden');
  }

  function triggerBatchDoubleCollect() {
    const occupiedWithPending = apartments.filter(a => {
      const r = gameState.rooms[a.id];
      return r && r.unlocked && r.occupied && Math.floor(r.pendingCoins || 0) > 0;
    });

    if (!occupiedWithPending.length) {
      showToast('Chưa có tiền thuê chờ thu ở các phòng — đợi cư dân tích xu nhé!');
      return;
    }

    closeRoomsSummaryModal();
    startSpecialExam({
      type: 'cloze_x2',
      title: `Thu Gộp x2 (${occupiedWithPending.length} phòng)`,
      badge: '✏️ Điền Từ Vào Ví Dụ (Thu Gộp x2)',
      total: 1,
      timeLimit: 0,
      preferExample: true,
      onSuccess: () => {
        let total = 0;
        occupiedWithPending.forEach(apt => {
          const r = gameState.rooms[apt.id];
          const amt = Math.floor(r.pendingCoins || 0) * 2;
          r.pendingCoins = 0;
          gameState.coins += amt;
          total += amt;
          spawnFloatingCoin(apt.x + apt.w / 2, apt.y + 40, `✨ x2 +${amt}`);
        });
        gameState.reputation += 4;
        saveGameState();
        updateHud();
        spawnFireworks(camera.x, camera.y - 40);
        showToast(`🎉 Thu gộp x2 thành công! Tổng nhận +${total} xu từ ${occupiedWithPending.length} phòng!`);
      }
    });
  }

  function renderRoomsSummaryModal() {
    if (!dom.roomsSummaryBody || !dom.roomsSummaryToolbar) return;
    const totalPending = apartments.reduce((sum, a) => {
      const r = gameState.rooms[a.id];
      return sum + (r?.occupied ? Math.floor(r.pendingCoins || 0) : 0);
    }, 0);
    const occupiedCount = apartments.filter(a => gameState.rooms[a.id]?.occupied).length;

    if (dom.roomsModalBadge) {
      dom.roomsModalBadge.textContent = `${gameState.floorsCount} Tầng • ${occupiedCount}/${apartments.length} phòng đang thuê`;
    }

    dom.roomsSummaryToolbar.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <span class="pill-tag pill-butter">🪙 Chờ thu: ${totalPending} xu</span>
        <span class="pill-tag pill-sage">📈 Buff toàn tòa: +${Math.round((getGlobalRentMultiplier() - 1) * 100)}%</span>
      </div>
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <button class="btn btn-sm btn-sage" id="btnBatchCollectX2" type="button">✨ Thu gộp x2 (1 từ)</button>
        <button class="btn btn-sm btn-peach" id="btnBatchCollectQuick" type="button">🪙 Thu nhanh tất cả</button>
      </div>
    `;

    document.getElementById('btnBatchCollectX2')?.addEventListener('click', triggerBatchDoubleCollect);
    document.getElementById('btnBatchCollectQuick')?.addEventListener('click', () => {
      collectAllRent();
      renderRoomsSummaryModal();
    });

    const floorBlocks = [];
    for (let f = 1; f <= gameState.floorsCount; f++) {
      const floorApts = apartments.filter(a => a.floor === f);
      const tierLabel = f <= 2 ? 'Studio' : f <= 4 ? 'Ban Công Hoa' : 'Cao Cấp';
      const tierPill = f <= 2 ? 'pill-butter' : f <= 4 ? 'pill-peach' : 'pill-lavender';

      const rows = floorApts.map(apt => {
        const r = gameState.rooms[apt.id];
        const profile = getResidentProfileForRoom(apt.id);
        const residentText = !r.unlocked ? '🔒 Chưa mở' : !r.occupied ? 'Phòng trống' : `${profile.name} (Lv.${r.residentLevel || 1})`;
        const bonusPct = getRoomBonusPercent(apt.id);
        const pending = Math.floor(r.pendingCoins || 0);
        const actionHtml = !r.unlocked
          ? `<button class="btn btn-sm btn-ghost" data-room-go="${apt.id}" type="button">Tới tầng</button>`
          : !r.occupied
            ? `<button class="btn btn-sm btn-peach" data-room-invite="${apt.id}" type="button">Mời thuê</button>`
            : `<button class="btn btn-sm btn-sage" data-room-collect="${apt.id}" type="button">Thu nhanh (${pending} xu)</button>`;

        return `
          <tr>
            <td><strong>${apt.code}</strong></td>
            <td>${escapeHtml(residentText)}</td>
            <td><span class="pill-tag ${tierPill}" style="font-size:0.72rem;">${tierLabel}</span></td>
            <td>+${bonusPct}%</td>
            <td>${actionHtml}</td>
          </tr>
        `;
      }).join('');

      floorBlocks.push(`
        <div class="floor-group-block">
          <div class="floor-group-title">
            <span class="pill-tag pill-sage">Tầng T${f}</span>
            <span>${getTierMeta(f).name}</span>
          </div>
          <table class="rooms-table">
            <thead>
              <tr>
                <th>Phòng</th>
                <th>Cư dân</th>
                <th>Hạng phòng</th>
                <th>% Tiền thuê</th>
                <th style="text-align:right;">Thao tác</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `);
    }

    dom.roomsSummaryBody.innerHTML = floorBlocks.join('');

    dom.roomsSummaryBody.querySelectorAll('[data-room-collect]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.roomCollect;
        const amt = collectRoomRent(id, 1);
        if (amt > 0) showToast(`🪙 Thu nhanh +${amt} xu từ P.${id}`);
        renderRoomsSummaryModal();
      });
    });

    dom.roomsSummaryBody.querySelectorAll('[data-room-invite]').forEach(btn => {
      btn.addEventListener('click', () => {
        const apt = apartments.find(a => a.id === btn.dataset.roomInvite);
        if (apt) {
          closeRoomsSummaryModal();
          openRoomActionModal({ type: 'invite', apt });
        }
      });
    });

    dom.roomsSummaryBody.querySelectorAll('[data-room-go]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.roomGo;
        closeRoomsSummaryModal();
        focusRoom(id);
      });
    });
  }

  // ---------------- MODAL [6] TIỆC BBQ SÂN THƯỢNG & XẾP HẠNG ----------------
  function openBbqModal() {
    if (!dom.bbqModal) return;
    renderBbqModal();
    dom.bbqModal.classList.remove('hidden');
  }

  function closeBbqModal() {
    dom.bbqModal?.classList.add('hidden');
  }

  function renderBbqModal() {
    if (!dom.bbqModalBody) return;
    const avgSat = getAverageSatisfaction();
    const stars = Math.max(1, Math.min(5, Math.round((avgSat / 100) * 3.5 + gameState.buildingLevel * 0.18)));
    const starText = '⭐'.repeat(stars) + '☆'.repeat(5 - stars);
    const bbqCost = 60;

    const occupiedRooms = apartments
      .filter(a => gameState.rooms[a.id]?.occupied)
      .map(a => ({
        apt: a,
        room: gameState.rooms[a.id],
        profile: getResidentProfileForRoom(a.id),
        sat: getRoomSatisfaction(a.id)
      }))
      .sort((a, b) => b.sat - a.sat);

    const rankHtml = occupiedRooms.length
      ? occupiedRooms.map((item, idx) => `
          <div class="rank-item">
            <div class="rank-left">
              <span class="rank-badge">#${idx + 1}</span>
              <div>
                <div class="card-row-title">${escapeHtml(item.profile.name)} <span class="pill-tag pill-peach" style="font-size:0.7rem;">${item.apt.code}</span></div>
                <div class="card-row-sub">${escapeHtml(item.profile.role)} • Hài lòng: <strong>😊 ${item.sat}%</strong></div>
              </div>
            </div>
            <button class="btn btn-sm btn-peach" type="button" data-gift-room="${item.apt.id}" ${gameState.coins < 35 ? 'disabled' : ''}>
              🎁 Tặng quà (35 xu)
            </button>
          </div>
        `).join('')
      : `<p class="muted-text" style="text-align:center; padding:24px 0;">Chưa có cư dân nào thuê phòng.</p>`;

    dom.bbqModalBody.innerHTML = `
      <div class="bbq-hero-card">
        <div>
          <div class="star-bar">${starText}</div>
          <div class="card-row-title" style="margin-top:4px;">Xếp hạng tòa nhà: ${stars}/5 Sao • Hài lòng TB ${avgSat}%</div>
          <div class="card-row-sub">Tổ chức tiệc BBQ sân thượng để tăng +5% hài lòng cho toàn bộ cư dân!</div>
        </div>
        <button class="btn btn-sage" id="btnHostBbqParty" type="button" ${gameState.coins < bbqCost ? 'disabled' : ''}>
          🍖 Mở Tiệc BBQ (${bbqCost} xu)
        </button>
      </div>
      <div class="rank-list">${rankHtml}</div>
    `;

    document.getElementById('btnHostBbqParty')?.addEventListener('click', () => {
      if (gameState.coins < bbqCost) return;
      gameState.coins -= bbqCost;
      gameState.reputation += 6;
      occupiedRooms.forEach(item => {
        item.room.satisfactionBonus = Math.min(18, (item.room.satisfactionBonus || 0) + 5);
      });
      saveGameState();
      updateHud();
      spawnFireworks(WORLD.width / 2, getRoofTopY() + 20);
      showToast('🍖 Tiệc BBQ sân thượng thành công! Toàn bộ cư dân +5% hài lòng!');
      renderBbqModal();
    });

    dom.bbqModalBody.querySelectorAll('[data-gift-room]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (gameState.coins < 35) return;
        const roomId = btn.dataset.giftRoom;
        const r = gameState.rooms[roomId];
        if (!r) return;
        gameState.coins -= 35;
        gameState.reputation += 3;
        r.satisfactionBonus = Math.min(18, (r.satisfactionBonus || 0) + 6);
        saveGameState();
        updateHud();
        const res = residents.find(x => x.roomId === roomId);
        if (res) {
          triggerBubble(res, 'heart', 4.0);
          spawnSparkles(res.x, res.y - 30, 18);
        }
        showToast(`🎁 Đã tặng quà cho cư dân P.${roomId}! (+6% hài lòng)`);
        renderBbqModal();
      });
    });
  }

  // ---------------- MODAL [7] HỢP ĐỒNG TĂNG BUFF THU NHẬP ----------------
  function openContractsModal() {
    if (!dom.contractsModal) return;
    renderContractsModal();
    dom.contractsModal.classList.remove('hidden');
  }

  function closeContractsModal() {
    dom.contractsModal?.classList.add('hidden');
  }

  function renderContractsModal() {
    if (!dom.contractsGridList) return;
    const buffs = getContractBuffs();
    if (dom.contractsActiveSummary) {
      dom.contractsActiveSummary.textContent = `Đang cộng: +${buffs.coinPct}% Xu • +${buffs.satBonus}% Hài lòng`;
    }

    dom.contractsGridList.innerHTML = CONTRACT_CATALOG.map(c => {
      const signed = Boolean(gameState.contracts?.[c.id]);
      const buffBadges = [
        c.coinBonusPct ? `<span class="pill-tag pill-butter">+${c.coinBonusPct}% Xu</span>` : '',
        c.satBonus ? `<span class="pill-tag pill-peach">+${c.satBonus}% Hài lòng</span>` : ''
      ].join(' ');

      return `
        <div class="contract-card ${signed ? 'is-signed' : ''}">
          <div>
            <div class="card-row-head">
              <div class="card-row-title">${c.icon} ${c.title}</div>
              <span class="pill-tag ${signed ? 'pill-sage' : c.pill}">${signed ? '✓ Đã ký' : `🪙 ${c.cost} xu`}</span>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:7px;">${buffBadges}</div>
            <p class="card-row-sub" style="margin-top:7px;">${c.desc}</p>
          </div>
          <button
            class="btn btn-sm ${signed ? 'btn-ghost' : 'btn-sage'}"
            type="button"
            data-sign-contract="${c.id}"
            ${signed || gameState.coins < c.cost ? 'disabled' : ''}
          >
            ${signed ? '✓ Hợp đồng đang có hiệu lực' : gameState.coins < c.cost ? `Cần ${c.cost} xu` : `✍️ Ký Hợp Đồng (${c.cost} xu)`}
          </button>
        </div>
      `;
    }).join('');

    dom.contractsGridList.querySelectorAll('[data-sign-contract]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.signContract;
        const c = CONTRACT_CATALOG.find(x => x.id === id);
        if (!c || gameState.contracts?.[id] || gameState.coins < c.cost) return;
        gameState.coins -= c.cost;
        if (!gameState.contracts) gameState.contracts = {};
        gameState.contracts[id] = true;
        gameState.reputation += 8;
        saveGameState();
        updateHud();
        showToast(`📜 Đã ký "${c.title}"! Buff thu nhập & hài lòng đã kích hoạt!`);
        renderContractsModal();
      });
    });
  }

  // ---------------- MODAL [9] HỒ SƠ CƯ DÂN & THI LÊN CẤP ----------------
  function openResidentsModal() {
    if (!dom.residentsModal) return;
    renderResidentsModal();
    dom.residentsModal.classList.remove('hidden');
  }

  function closeResidentsModal() {
    dom.residentsModal?.classList.add('hidden');
  }

  function renderResidentsModal() {
    if (!dom.residentsGridList) return;
    const occupiedApts = apartments.filter(a => gameState.rooms[a.id]?.occupied);
    if (dom.residentsCountBadge) {
      dom.residentsCountBadge.textContent = `${occupiedApts.length} cư dân đang sinh sống`;
    }

    if (!occupiedApts.length) {
      dom.residentsGridList.innerHTML = `<p class="muted-text" style="grid-column:1/-1; text-align:center; padding:24px 0;">Chưa có cư dân nào thuê phòng.</p>`;
      return;
    }

    dom.residentsGridList.innerHTML = occupiedApts.map(apt => {
      const r = gameState.rooms[apt.id];
      const profile = getResidentProfileForRoom(apt.id);
      const lv = Math.max(1, r.residentLevel || 1);
      const isMax = lv >= MAX_RESIDENT_LEVEL;
      const rent = getRoomRentPerCycle(apt.id);
      return `
        <div class="resident-card">
          <div>
            <div class="card-row-head">
              <div class="card-row-title">👤 ${escapeHtml(profile.name)} <span class="pill-tag pill-peach" style="font-size:0.7rem;">${apt.code}</span></div>
              <span class="pill-tag pill-lavender">Lv.${lv}/${MAX_RESIDENT_LEVEL}</span>
            </div>
            <div class="card-row-sub" style="margin-top:6px;">
              Nghề nghiệp: <strong>${escapeHtml(profile.role)}</strong><br/>
              Tiền thuê hiện tại: <strong>🪙 ${rent} xu/lượt</strong> (+${(lv - 1) * 12}% từ cấp cư dân)
            </div>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-sm btn-ghost" data-res-focus="${apt.id}" type="button">🏡 Xem phòng</button>
            <button class="btn btn-sm ${isMax ? 'btn-ghost' : 'btn-sage'}" style="flex:1;" data-res-levelup="${apt.id}" type="button" ${isMax ? 'disabled' : ''}>
              ${isMax ? '✓ Đạt tối đa Lv.5' : `🎓 Thi lên cấp Lv.${lv + 1}`}
            </button>
          </div>
        </div>
      `;
    }).join('');

    dom.residentsGridList.querySelectorAll('[data-res-focus]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.resFocus;
        closeResidentsModal();
        focusRoom(id);
      });
    });

    dom.residentsGridList.querySelectorAll('[data-res-levelup]').forEach(btn => {
      btn.addEventListener('click', () => {
        const roomId = btn.dataset.resLevelup;
        const r = gameState.rooms[roomId];
        if (!r || (r.residentLevel || 1) >= MAX_RESIDENT_LEVEL) return;
        const profile = getResidentProfileForRoom(roomId);
        const nextLv = (r.residentLevel || 1) + 1;

        const applyLevelUp = () => {
          r.residentLevel = nextLv;
          gameState.reputation += 5;
          saveGameState();
          updateHud();
          const ent = residents.find(x => x.roomId === roomId);
          if (ent) {
            triggerBubble(ent, 'heart', 4.0);
            spawnSparkles(ent.x, ent.y - 34, 24);
          }
          showToast(`🎓 ${profile.name} (P.${roomId}) đã lên Lv.${nextLv}! (+12% tiền thuê phòng)`);
          if (!dom.residentsModal?.classList.contains('hidden')) {
            renderResidentsModal();
          }
        };

        if (window.SRSApp?.openChallenge) {
          window.SRSApp.openChallenge({
            title: `🎓 Thi lên cấp ${profile.name} → Lv.${nextLv}`,
            badge: `P.${roomId} • +12% Tiền thuê phòng`,
            rewardText: `Lên Lv.${nextLv}`,
            continuous: false,
            onSuccess: applyLevelUp
          });
        } else {
          applyLevelUp();
        }
      });
    });
  }

  // ---------------- [Space] THU X2 (ĐIỀN TỪ VÀO CÂU VÍ DỤ) ----------------
  function triggerDoubleCollectForSelected() {
    const apt = apartments.find(a => a.id === gameState.selectedRoomId);
    const r = apt ? gameState.rooms[apt.id] : null;
    if (!apt || !r || !r.occupied) {
      showToast('Chọn một phòng đang có cư dân để Thu x2 nhé!');
      return;
    }

    startSpecialExam({
      type: 'cloze_x2',
      title: `Thu Tiền Thuê x2 • ${apt.code}`,
      badge: '✏️ Điền Từ Vào Ví Dụ (x2 Xu)',
      total: 1,
      timeLimit: 0,
      preferExample: true,
      onSuccess: () => {
        const earned = collectRoomRent(apt.id, 2);
        showToast(`🎉 Chính xác! Đã thu x2 (+${earned} xu) từ ${apt.code}!`);
      }
    });
  }

  // ---------------- MODAL XÁC NHẬN MỞ KHÓA PHÒNG & MỜI CƯ DÂN ----------------
  let pendingModalAction = null;

  function openRoomActionModal(action) {
    pendingModalAction = action;
    if (!dom.roomActionModal) return;

    if (action.type === 'unlock') {
      const apt = action.apt;
      const canAfford = gameState.coins >= apt.unlockCost;
      dom.roomActionTitle.textContent = `🔓 Mở khóa ${apt.code}`;
      dom.roomActionBody.innerHTML = `
        <p>Tháo giàn giáo và mở khóa căn hộ <strong>${apt.code}</strong> (${apt.tierName}) tại Tầng ${apt.floor}.</p>
        <div class="room-action-cost">🪙 Chi phí: ${apt.unlockCost} xu (Hiện có: ${Math.floor(gameState.coins)} xu)</div>
      `;
      dom.btnConfirmRoomAction.textContent = canAfford ? `Mở khóa (${apt.unlockCost} xu)` : 'Chưa đủ xu';
      dom.btnConfirmRoomAction.disabled = !canAfford;
    } else if (action.type === 'invite') {
      const apt = action.apt;
      const profile = getResidentProfileForRoom(apt.id);
      const canAfford = gameState.coins >= apt.inviteCost;
      dom.roomActionTitle.textContent = `👋 Mời cư dân vào ${apt.code}`;
      dom.roomActionBody.innerHTML = `
        <p>Mời <strong>${profile.name}</strong> (${profile.role}) chuyển vào <strong>${apt.code}</strong>.</p>
        <p style="margin-top:6px; color:#8A776C;">Thu nhập dự kiến: <strong>🪙 ${getRoomRentPerCycle(apt.id)} xu / lượt</strong>.</p>
        <div class="room-action-cost">🪙 Chi phí mời: ${apt.inviteCost} xu (Hiện có: ${Math.floor(gameState.coins)} xu)</div>
      `;
      dom.btnConfirmRoomAction.textContent = canAfford ? `Mời vào ở (${apt.inviteCost} xu)` : 'Chưa đủ xu';
      dom.btnConfirmRoomAction.disabled = !canAfford;
    }

    dom.roomActionModal.classList.remove('hidden');
  }

  function closeRoomActionModal() {
    pendingModalAction = null;
    dom.roomActionModal?.classList.add('hidden');
  }

  function confirmRoomAction() {
    if (!pendingModalAction) return;
    const { type, apt } = pendingModalAction;
    const r = gameState.rooms[apt.id];

    if (type === 'unlock' && !r.unlocked && gameState.coins >= apt.unlockCost) {
      gameState.coins -= apt.unlockCost;
      r.unlocked = true;
      gameState.reputation += 5;
      gameState.selectedRoomId = apt.id;
      saveGameState();
      updateHud();
      spawnSparkles(apt.x + apt.w / 2, apt.y + apt.h / 2, 26);
      showToast(`🎉 Đã mở khóa ${apt.code}!`);
    } else if (type === 'invite' && r.unlocked && !r.occupied && gameState.coins >= apt.inviteCost) {
      gameState.coins -= apt.inviteCost;
      r.occupied = true;
      r.rentTimer = 0;
      r.pendingCoins = 0;
      gameState.reputation += 6;
      gameState.selectedRoomId = apt.id;
      syncResidentsWithState();
      saveGameState();
      updateHud();
      spawnSparkles(apt.x + apt.w / 2, apt.y + apt.h / 2, 22);
      const profile = getResidentProfileForRoom(apt.id);
      showToast(`🏡 ${profile.name} đã chuyển vào ${apt.code}!`);
    }

    closeRoomActionModal();
  }

  // ---------------- HÀM HỖ TRỢ VẼ 2D ----------------
  function roundRect(x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function fillStrokeRect(x, y, w, h, r, fill, stroke = PALETTE.choco, lw = 1.6) {
    roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke && lw > 0) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }

  // ---------------- VẼ BỐI CẢNH, MÁI NHÀ & TẦNG TRỆT (4 TIỆN ÍCH) ----------------
  function drawSkyAndGround(time) {
    const topSky = getRoofTopY() - 500;
    const skyGrad = ctx.createLinearGradient(0, topSky, 0, WORLD.groundY);
    skyGrad.addColorStop(0, '#F3EDE0');
    skyGrad.addColorStop(0.55, '#FAF4E8');
    skyGrad.addColorStop(1, '#FDF8F0');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-600, topSky, WORLD.width + 1200, WORLD.groundY - topSky);

    const cloudBaseY = getRoofTopY();
    clouds.forEach(c => {
      ctx.save();
      ctx.translate(c.x, cloudBaseY + c.yOffset);
      ctx.scale(c.s, c.s);
      ctx.fillStyle = 'rgba(255, 253, 249, 0.92)';
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.arc(28, -8, 30, 0, Math.PI * 2);
      ctx.arc(58, -1, 22, 0, Math.PI * 2);
      ctx.arc(30, 9, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    ctx.fillStyle = '#E5EEDB';
    ctx.beginPath();
    ctx.moveTo(-500, WORLD.groundY);
    ctx.quadraticCurveTo(180, WORLD.groundY - 95, 580, WORLD.groundY);
    ctx.quadraticCurveTo(1180, WORLD.groundY - 110, WORLD.width + 500, WORLD.groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(-600, WORLD.groundY, WORLD.width + 1200, 38);
    ctx.fillStyle = PALETTE.soil;
    ctx.fillRect(-600, WORLD.groundY + 38, WORLD.width + 1200, 420);

    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-600, WORLD.groundY);
    ctx.lineTo(WORLD.width + 600, WORLD.groundY);
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      fillStrokeRect(34 + i * 44, WORLD.groundY + 7, 30, 10, 5, '#F7EFE3', PALETTE.choco, 1.3);
      fillStrokeRect(WORLD.buildingX + WORLD.buildingW + 22 + i * 44, WORLD.groundY + 7, 30, 10, 5, '#F7EFE3', PALETTE.choco, 1.3);
    }

    drawGardenTree(66, WORLD.groundY, time, 1.0);
    drawGardenTree(WORLD.buildingX + WORLD.buildingW + 104, WORLD.groundY, time + 1.6, 0.94);
    drawFlowerBush(132, WORLD.groundY, '#A8C69F', '#FADADD');
    drawFlowerBush(WORLD.buildingX + WORLD.buildingW + 38, WORLD.groundY, '#99BA8F', '#FCE694');
  }

  function drawGardenTree(x, groundY, time, scale) {
    const sway = Math.sin(time * 1.4) * 2.5;
    ctx.save();
    ctx.translate(x, groundY);
    ctx.scale(scale, scale);
    fillStrokeRect(-9, -82, 18, 82, 6, '#B89166', PALETTE.choco, 1.8);
    ctx.fillStyle = '#A8C69F';
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.8;
    [
      { cx: -24 + sway * 0.7, cy: -90, r: 25 },
      { cx: 24 + sway * 0.7, cy: -88, r: 24 },
      { cx: sway, cy: -114, r: 32 }
    ].forEach(p => {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.fillStyle = PALETTE.grassLight;
    ctx.beginPath();
    ctx.arc(-6 + sway, -120, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.peach;
    [[-16, -92], [18, -94], [6, -120]].forEach(([fx, fy]) => {
      ctx.beginPath();
      ctx.arc(fx + sway * 0.8, fy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawFlowerBush(x, groundY, bushColor, flowerColor) {
    ctx.fillStyle = bushColor;
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x - 12, groundY - 10, 12, Math.PI, 0);
    ctx.arc(x + 2, groundY - 14, 15, Math.PI, 0);
    ctx.arc(x + 16, groundY - 9, 11, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flowerColor;
    [[-10, -13], [3, -18], [13, -11]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(x + dx, groundY + dy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function getBuildFloorButtonRect() {
    const bx = WORLD.buildingX;
    const bw = WORLD.buildingW;
    const topY = getFloorTopY(gameState.floorsCount);
    const btnW = 326;
    const btnH = 38;
    return { x: bx + bw / 2 - btnW / 2, y: topY - 58, w: btnW, h: btnH };
  }

  function drawBuildingShellAndRoof(time) {
    const bx = WORLD.buildingX;
    const bw = WORLD.buildingW;
    const topY = getFloorTopY(gameState.floorsCount);
    const totalH = (gameState.floorsCount + 1) * WORLD.floorH;

    ctx.fillStyle = 'rgba(92, 75, 67, 0.14)';
    roundRect(bx - 16, WORLD.groundY - 4, bw + 32, 14, 7);
    ctx.fill();

    fillStrokeRect(bx + bw - 168, topY - 96, 34, 52, 5, '#E4C7B7', PALETTE.choco, 2);
    fillStrokeRect(bx + bw - 174, topY - 102, 46, 10, 4, '#F7EFE3', PALETTE.choco, 2);

    chimneyPuffs.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.maxAge) * 0.55;
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    ctx.beginPath();
    ctx.moveTo(bx - 30, topY + 2);
    ctx.lineTo(bx + 44, topY - 76);
    ctx.lineTo(bx + bw - 44, topY - 76);
    ctx.lineTo(bx + bw + 30, topY + 2);
    ctx.closePath();
    ctx.fillStyle = PALETTE.roofMain;
    ctx.fill();
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(92, 75, 67, 0.15)';
    ctx.lineWidth = 1.4;
    for (let x = bx + 60; x < bx + bw - 50; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, topY - 74);
      ctx.lineTo(x - 14, topY - 2);
      ctx.stroke();
    }

    drawFlowerBush(bx + 120, topY - 74, '#A8C69F', '#FCE694');
    drawFlowerBush(bx + bw - 220, topY - 74, '#A8C69F', '#FADADD');

    // Biển tương tác Thăng Cấp / Xây Tầng Mới trên nóc
    const btn = getBuildFloorButtonRect();
    const isHoverBuild = hoveredTarget?.type === 'buildFloor';
    const check = checkLevelUpEligibility();
    const next = check.next;

    fillStrokeRect(btn.x, btn.y + 3, btn.w, btn.h, 16, '#E6D5C3', null, 0);
    const btnBg = !next
      ? PALETTE.lavender
      : check.eligible
        ? (isHoverBuild ? PALETTE.sage : PALETTE.butter)
        : (isHoverBuild ? PALETTE.butterSoft : '#FFFDF9');

    fillStrokeRect(btn.x, isHoverBuild ? btn.y - 1 : btn.y, btn.w, btn.h, 16, btnBg, PALETTE.choco, 1.8);
    ctx.fillStyle = PALETTE.choco;
    ctx.font = '800 12.5px Nunito, "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let label = '👑 Đại Đô Thị Pastel (Lv.10 Max)';
    if (next) {
      const floorHint = next.floors > gameState.floorsCount ? `+ Xây Tầng T${next.floors}` : `Thăng Cấp Lv.${next.level}`;
      label = check.eligible ? `✨ ${floorHint} (Đủ điều kiện!)` : `${floorHint} • 🪙 ${next.cost} xu`;
    }
    ctx.fillText(label, btn.x + btn.w / 2, (isHoverBuild ? btn.y - 1 : btn.y) + btn.h / 2 + 0.5);

    for (let i = 0; i < 21; i++) {
      const lx = bx + 18 + i * ((bw - 36) / 20);
      const ly = topY + 5 + Math.sin(i * 0.9) * 2;
      const glow = 0.72 + Math.sin(time * 2.6 + i) * 0.28;
      ctx.fillStyle = `rgba(255, 236, 179, ${glow})`;
      ctx.beginPath();
      ctx.arc(lx, ly, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    fillStrokeRect(bx, topY, bw, totalH, 6, PALETTE.cream, PALETTE.choco, 2.4);
  }

  function drawGroundFloor() {
    const fy = getFloorBottomY(0);
    const topY = getFloorTopY(0);
    const z1X = WORLD.buildingX;
    const z2X = z1X + WORLD.roomW;
    const z3X = WORLD.shaftX + WORLD.shaftW;
    const z4X = z3X + WORLD.roomW;
    const zw = WORLD.roomW;

    // 1. QUẦY LỄ TÂN
    ctx.fillStyle = '#FDF7EC';
    ctx.fillRect(z1X + 2, topY + 2, zw - 2, WORLD.floorH - 4);
    ctx.fillStyle = '#EFE3CF';
    ctx.fillRect(z1X + 2, fy - 48, zw - 2, 46);
    fillStrokeRect(z1X, fy - 8, zw, 8, 0, PALETTE.woodMid, PALETTE.choco, 1.5);
    fillStrokeRect(z1X - 2, fy - 92, 12, 84, 3, PALETTE.glass, PALETTE.choco, 1.8);
    drawZoneSign(z1X + zw / 2, topY + 24, `🛎️ LỄ TÂN Lv.${gameState.amenities.reception || 0}`, PALETTE.sage);

    const deskX = z1X + 68;
    fillStrokeRect(deskX, fy - 44, 152, 36, 8, PALETTE.woodMid, PALETTE.choco, 1.8);
    fillStrokeRect(deskX - 5, fy - 49, 162, 8, 4, '#FFFDF9', PALETTE.choco, 1.6);
    fillStrokeRect(deskX + 24, fy - 66, 28, 17, 4, '#FFFDF9', PALETTE.choco, 1.5);
    drawPottedPlant(z1X + 34, fy - 8, 30);

    // 2. PHÒNG GIẶT TỰ ĐỘNG
    const laundryLv = gameState.amenities.laundry || 0;
    ctx.fillStyle = '#F7F4FC';
    ctx.fillRect(z2X, topY + 2, zw, WORLD.floorH - 4);
    ctx.fillStyle = '#E8E0F4';
    ctx.fillRect(z2X, fy - 48, zw, 46);
    fillStrokeRect(z2X, fy - 8, zw, 8, 0, PALETTE.woodLight, PALETTE.choco, 1.5);
    drawZoneSign(z2X + zw / 2, topY + 24, `🧺 PHÒNG GIẶT Lv.${laundryLv}`, PALETTE.lavender);

    const machCount = Math.max(1, laundryLv);
    for (let m = 0; m < machCount; m++) {
      const mx = z2X + 44 + m * 76;
      fillStrokeRect(mx, fy - 58, 52, 50, 8, '#FFFDF9', PALETTE.choco, 1.6);
      ctx.fillStyle = laundryLv > 0 ? PALETTE.glass : '#EFE6D8';
      ctx.beginPath();
      ctx.arc(mx + 26, fy - 30, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 3. THƯ VIỆN CHUNG
    const libLv = gameState.amenities.library || 0;
    ctx.fillStyle = '#FAF8F0';
    ctx.fillRect(z3X, topY + 2, zw, WORLD.floorH - 4);
    ctx.fillStyle = '#E6EEDB';
    ctx.fillRect(z3X, fy - 48, zw, 46);
    fillStrokeRect(z3X, fy - 8, zw, 8, 0, PALETTE.woodMid, PALETTE.choco, 1.5);
    drawZoneSign(z3X + zw / 2, topY + 24, `📚 THƯ VIỆN Lv.${libLv}`, PALETTE.butter);
    drawBookshelf(z3X + 24, fy - 8, Math.max(1, libLv), 64);
    drawBookshelf(z3X + 102, fy - 8, Math.max(1, libLv), 64);
    drawSofa(z3X + 188, fy - 8, PALETTE.sage, Math.max(1, libLv));

    // 4. HỒ BƠI MINI
    const poolLv = gameState.amenities.pool || 0;
    ctx.fillStyle = '#F2FAFC';
    ctx.fillRect(z4X, topY + 2, zw - 2, WORLD.floorH - 4);
    ctx.fillStyle = '#DCEFF5';
    ctx.fillRect(z4X, fy - 48, zw - 2, 46);
    fillStrokeRect(z4X, fy - 8, zw, 8, 0, PALETTE.woodLight, PALETTE.choco, 1.5);
    drawZoneSign(z4X + zw / 2, topY + 24, `🏊 HỒ BƠI MINI Lv.${poolLv}`, PALETTE.peach);
    // Bể bơi pastel mini
    fillStrokeRect(z4X + 26, fy - 30, 210, 22, 10, poolLv > 0 ? '#A9DCEB' : '#E8EEF0', PALETTE.choco, 1.7);
    if (poolLv > 0) {
      // Phao hồng dễ thương trên mặt nước
      ctx.strokeStyle = PALETTE.peachMid;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(z4X + 115, fy - 20, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawPottedPlant(z4X + 264, fy - 8, 30);

    ctx.fillStyle = 'rgba(92, 75, 67, 0.25)';
    ctx.fillRect(z2X, topY + 2, 1.5, WORLD.floorH - 10);
    ctx.fillRect(z4X, topY + 2, 1.5, WORLD.floorH - 10);
  }

  function drawZoneSign(cx, y, text, bgColor) {
    ctx.save();
    ctx.font = '800 10px Nunito, "Be Vietnam Pro", sans-serif';
    const w = Math.max(114, ctx.measureText(text).width + 20);
    fillStrokeRect(cx - w / 2, y - 11, w, 22, 11, bgColor, PALETTE.choco, 1.4);
    ctx.fillStyle = PALETTE.choco;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, y + 0.5);
    ctx.restore();
  }

  function drawShaftAndElevator() {
    const sx = WORLD.shaftX;
    const sw = WORLD.shaftW;
    const topY = getFloorTopY(gameState.floorsCount);
    const totalH = (gameState.floorsCount + 1) * WORLD.floorH;

    ctx.fillStyle = '#F2EAE0';
    ctx.fillRect(sx, topY + 2, sw, totalH - 4);

    ctx.strokeStyle = 'rgba(92, 75, 67, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx + sw / 2 - 12, topY + 8);
    ctx.lineTo(sx + sw / 2 - 12, WORLD.groundY - 8);
    ctx.moveTo(sx + sw / 2 + 12, topY + 8);
    ctx.lineTo(sx + sw / 2 + 12, WORLD.groundY - 8);
    ctx.stroke();

    for (let f = 0; f <= gameState.floorsCount; f++) {
      const fy = getFloorBottomY(f);
      const ceilY = getFloorTopY(f);
      fillStrokeRect(sx, fy - 8, sw, 8, 0, PALETTE.woodDark, PALETTE.choco, 1.5);
      fillStrokeRect(sx + sw / 2 - 18, ceilY + 12, 36, 18, 9, '#FFFDF9', PALETTE.choco, 1.3);
      ctx.fillStyle = PALETTE.choco;
      ctx.font = '800 10px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`T${f}`, sx + sw / 2, ceilY + 21.5);

      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 2;
      [sx, sx + sw].forEach(wx => {
        ctx.beginPath();
        ctx.moveTo(wx, ceilY);
        ctx.lineTo(wx, fy - 64);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.woodDark;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(wx, fy - 64);
        ctx.lineTo(wx, fy - 8);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.choco;
        ctx.lineWidth = 2;
      });
    }

    const cabW = 54;
    const cabH = 74;
    const cabX = sx + (sw - cabW) / 2;
    const cabY = elevator.y - 8 - cabH;
    fillStrokeRect(cabX, cabY, cabW, cabH, 10, PALETTE.glass, PALETTE.choco, 1.8);
    fillStrokeRect(cabX + 4, cabY + 4, cabW - 8, 12, 5, PALETTE.peach, PALETTE.choco, 1.2);
    ctx.fillStyle = PALETTE.butter;
    ctx.beginPath();
    ctx.arc(cabX + cabW / 2, cabY + 10, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---------------- VẼ NỘI THẤT & PHÒNG ----------------
  function drawWindow(x, y, w, h, curtainColor, doubleLayer = false) {
    fillStrokeRect(x, y, w, h, 8, PALETTE.glass, PALETTE.choco, 1.6);
    ctx.save();
    roundRect(x + 2, y + 2, w - 4, h - 4, 6);
    ctx.clip();
    ctx.fillStyle = PALETTE.glassHighlight;
    ctx.beginPath();
    ctx.moveTo(x + 8, y);
    ctx.lineTo(x + 24, y);
    ctx.lineTo(x + 4, y + h);
    ctx.lineTo(x - 10, y + h);
    ctx.closePath();
    ctx.fill();

    if (doubleLayer) {
      ctx.fillStyle = 'rgba(255, 253, 249, 0.65)';
      ctx.fillRect(x, y, 20, h);
      ctx.fillRect(x + w - 20, y, 20, h);
    }

    ctx.fillStyle = curtainColor;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 16, y);
    ctx.quadraticCurveTo(x + 10, y + h * 0.56, x, y + h * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w - 16, y);
    ctx.quadraticCurveTo(x + w - 10, y + h * 0.56, x + w, y + h * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x, y + h / 2);
    ctx.lineTo(x + w, y + h / 2);
    ctx.stroke();
    fillStrokeRect(x - 4, y + h - 2, w + 8, 5, 2.5, '#FFFDF9', PALETTE.choco, 1.4);
  }

  function drawHangingLamp(x, ceilingY, isChandelier = false) {
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, ceilingY);
    ctx.lineTo(x, ceilingY + 14);
    ctx.stroke();

    if (isChandelier) {
      ctx.fillStyle = 'rgba(255, 238, 190, 0.34)';
      ctx.beginPath();
      ctx.arc(x, ceilingY + 26, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 18, ceilingY + 22);
      ctx.quadraticCurveTo(x, ceilingY + 30, x + 18, ceilingY + 22);
      ctx.stroke();
      [-18, 0, 18].forEach((dx, idx) => {
        ctx.fillStyle = idx === 1 ? PALETTE.butter : PALETTE.peach;
        ctx.beginPath();
        ctx.arc(x + dx, ceilingY + (idx === 1 ? 26 : 21), 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      return;
    }

    ctx.fillStyle = 'rgba(255, 238, 195, 0.3)';
    ctx.beginPath();
    ctx.moveTo(x - 7, ceilingY + 20);
    ctx.lineTo(x + 7, ceilingY + 20);
    ctx.lineTo(x + 28, ceilingY + 62);
    ctx.lineTo(x - 28, ceilingY + 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F7E7C6';
    ctx.beginPath();
    ctx.arc(x, ceilingY + 20, 9.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawPottedPlant(x, floorY, height = 26) {
    ctx.fillStyle = '#E0A890';
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - 8, floorY - 12);
    ctx.lineTo(x + 8, floorY - 12);
    ctx.lineTo(x + 6, floorY);
    ctx.lineTo(x - 6, floorY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.sageMid;
    [
      { dx: -5, dy: -height + 8, rx: 5, ry: 9, rot: -0.35 },
      { dx: 5, dy: -height + 8, rx: 5, ry: 9, rot: 0.35 },
      { dx: 0, dy: -height + 3, rx: 5, ry: 10, rot: 0 }
    ].forEach(leaf => {
      ctx.save();
      ctx.translate(x + leaf.dx, floorY + leaf.dy);
      ctx.rotate(leaf.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf.rx, leaf.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawHerringboneFloor(x, y, w, h) {
    fillStrokeRect(x, y, w, h, 0, '#DFC4A0', PALETTE.choco, 1.5);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 1, y + 1, w - 2, h - 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(92, 75, 67, 0.24)';
    ctx.lineWidth = 1.2;
    for (let px = x - 8; px < x + w + 16; px += 14) {
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(px + 7, y + h);
      ctx.lineTo(px + 14, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGlassBalcony(apt, time) {
    if (apt.balconyW <= 0) return;
    const bx = apt.balconyX;
    const bw = apt.balconyW - 3;
    const fy = apt.fy - 8;
    const topY = apt.y + 30;
    const isLuxury = apt.tier === 'luxury';

    ctx.fillStyle = isLuxury ? '#EEF5FB' : '#F3F9F7';
    ctx.fillRect(bx, topY, bw, fy - topY);

    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx, topY);
    ctx.lineTo(bx, fy);
    ctx.stroke();

    if (isLuxury) {
      for (let i = 0; i < 4; i++) {
        const lx = bx + 10 + i * 14;
        const glow = 0.65 + Math.sin(time * 2.8 + i) * 0.35;
        ctx.fillStyle = `rgba(255, 232, 165, ${glow})`;
        ctx.beginPath();
        ctx.arc(lx, topY + 8, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawPottedPlant(bx + bw - 16, fy, isLuxury ? 32 : 24);
    ctx.fillStyle = isLuxury ? PALETTE.lavender : PALETTE.peach;
    ctx.beginPath();
    ctx.arc(bx + bw - 19, fy - 24, 3.5, 0, Math.PI * 2);
    ctx.arc(bx + bw - 12, fy - 27, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(227, 243, 245, 0.58)';
    ctx.fillRect(bx + 2, fy - 32, bw - 3, 32);
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx + 2, fy - 32, bw - 3, 32);
    fillStrokeRect(bx + 1, fy - 36, bw - 1, 5, 2, PALETTE.woodMid, PALETTE.choco, 1.3);

    fillStrokeRect(bx + 8, fy - 22, bw - 16, 10, 4, '#E0A890', PALETTE.choco, 1.2);
    const flowerCols = [PALETTE.peach, PALETTE.butter, PALETTE.lavender];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = flowerCols[i % flowerCols.length];
      ctx.beginPath();
      ctx.arc(bx + 16 + i * 12, fy - 25, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawBed(x, floorY, blanketColor, level = 1) {
    const w = 68;
    const headH = level >= 3 ? 42 : 34;
    fillStrokeRect(x, floorY - headH, 10, headH, 4, level >= 2 ? '#C69D71' : PALETTE.woodDark, PALETTE.choco, 1.5);
    fillStrokeRect(x + 4, floorY - 11, w - 6, 11, 3, PALETTE.woodMid, PALETTE.choco, 1.4);
    fillStrokeRect(x + 4, floorY - 22, w - 6, 13, 5, '#FFFDF9', PALETTE.choco, 1.5);
    fillStrokeRect(x + 11, floorY - 28, 16, 9, 4, '#FFFDF9', PALETTE.choco, 1.3);
    if (level >= 2) fillStrokeRect(x + 18, floorY - 32, 12, 7, 3.5, PALETTE.peach, PALETTE.choco, 1.2);
    fillStrokeRect(x + 25, floorY - 23, 41, 15, 5, blanketColor, PALETTE.choco, 1.5);
    if (level >= 3) {
      ctx.fillStyle = PALETTE.warmGlow;
      ctx.beginPath();
      ctx.arc(x + 5, floorY - headH - 4, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.butter;
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x + 5, floorY - headH - 4, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawDesk(x, floorY, level = 1) {
    const w = 54;
    fillStrokeRect(x + 17, floorY - 18, 20, 5, 2, level >= 2 ? PALETTE.peach : PALETTE.butterSoft, PALETTE.choco, 1.3);
    fillStrokeRect(x + 20, floorY - 13, 3.5, 13, 1.5, PALETTE.woodDark, PALETTE.choco, 1.2);
    fillStrokeRect(x + 31, floorY - 13, 3.5, 13, 1.5, PALETTE.woodDark, PALETTE.choco, 1.2);
    fillStrokeRect(x + 3, floorY - 29, 4.5, 29, 2, PALETTE.woodDark, PALETTE.choco, 1.4);
    fillStrokeRect(x + w - 16, floorY - 29, 13, 29, 3, PALETTE.woodMid, PALETTE.choco, 1.4);
    fillStrokeRect(x, floorY - 33, w, 6, 3, PALETTE.woodLight, PALETTE.choco, 1.5);
    if (level === 1) {
      fillStrokeRect(x + 10, floorY - 39, 16, 6, 2, PALETTE.sage, PALETTE.choco, 1.2);
    } else {
      fillStrokeRect(x + 8, floorY - 46, level >= 3 ? 25 : 20, 13, 3, '#FFFDF9', PALETTE.choco, 1.3);
    }
  }

  function drawSofa(x, floorY, color, level = 1) {
    const w = 56;
    fillStrokeRect(x + 5, floorY - 30, w - 10, 19, 7, color, PALETTE.choco, 1.5);
    fillStrokeRect(x, floorY - 21, 9, 17, 4, color, PALETTE.choco, 1.5);
    fillStrokeRect(x + w - 9, floorY - 21, 9, 17, 4, color, PALETTE.choco, 1.5);
    fillStrokeRect(x + 8, floorY - 15, w - 16, 10, 4, color, PALETTE.choco, 1.5);
    if (level >= 2) fillStrokeRect(x + 11, floorY - 25, 11, 9, 3, '#FFFDF9', PALETTE.choco, 1.2);
    if (level >= 3) fillStrokeRect(x + w - 22, floorY - 25, 11, 9, 3, PALETTE.butter, PALETTE.choco, 1.2);
  }

  function drawWardrobe(x, floorY, color, level = 1) {
    const w = 34;
    const h = level >= 2 ? 62 : 50;
    fillStrokeRect(x, floorY - h, w, h, 7, color, PALETTE.choco, 1.6);
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, floorY - h + 4);
    ctx.lineTo(x + w / 2, floorY - 4);
    ctx.stroke();
    if (level >= 2) {
      ctx.fillStyle = PALETTE.glass;
      ctx.beginPath();
      ctx.ellipse(x + w * 0.74, floorY - h / 2, 4.5, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (level >= 3) {
      fillStrokeRect(x + 10, floorY - h - 8, 14, 8, 2.5, '#E0A890', PALETTE.choco, 1.2);
      ctx.fillStyle = PALETTE.sageMid;
      ctx.beginPath();
      ctx.arc(x + 17, floorY - h - 11, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawBookshelf(x, floorY, level = 1, customW = 38) {
    const w = customW;
    const h = level >= 2 ? 66 : 52;
    fillStrokeRect(x, floorY - h, w, h, 6, PALETTE.woodMid, PALETTE.choco, 1.6);
    const rows = level >= 2 ? 3 : 2;
    const bookColors = [PALETTE.peach, PALETTE.sage, PALETTE.butter, PALETTE.lavender, '#FFFDF9'];
    const stepY = (h - 10) / rows;
    for (let r = 0; r < rows; r++) {
      const sy = floorY - h + 10 + (r + 1) * stepY - 4;
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x + 2, sy);
      ctx.lineTo(x + w - 2, sy);
      ctx.stroke();
      const count = Math.floor((w - 8) / 8);
      for (let b = 0; b < count; b++) {
        const bh = 10 + ((b + r) % 3) * 2;
        fillStrokeRect(x + 4 + b * 8, sy - bh, 6.5, bh, 1.5, bookColors[(r * 3 + b) % bookColors.length], PALETTE.choco, 0.95);
      }
    }
  }

  function drawApartments(time) {
    apartments.forEach(apt => {
      const r = gameState.rooms[apt.id];
      const fy = apt.fy;
      const topY = apt.y;
      const isSelected = gameState.selectedRoomId === apt.id;

      ctx.fillStyle = apt.wallColor;
      ctx.fillRect(apt.x + 1, topY + 1, apt.w - 2, apt.h - 2);
      ctx.fillStyle = apt.wainscot;
      ctx.fillRect(apt.x + 1, fy - 48, apt.w - 2 - apt.balconyW, 46);

      if (apt.tier === 'luxury') drawHerringboneFloor(apt.x, fy - 8, apt.w, 8);
      else fillStrokeRect(apt.x, fy - 8, apt.w, 8, 0, PALETTE.woodLight, PALETTE.choco, 1.5);

      if (!r.unlocked) {
        ctx.fillStyle = 'rgba(244, 234, 220, 0.88)';
        ctx.fillRect(apt.x + 2, topY + 2, apt.w - 4, apt.h - 10);
        ctx.strokeStyle = 'rgba(184, 145, 102, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(apt.x + 18, topY + 18);
        ctx.lineTo(apt.x + apt.w - 18, fy - 16);
        ctx.moveTo(apt.x + apt.w - 18, topY + 18);
        ctx.lineTo(apt.x + 18, fy - 16);
        ctx.stroke();
        ctx.strokeRect(apt.x + 18, topY + 18, apt.w - 36, apt.h - 34);

        const isHover = hoveredTarget?.type === 'unlock' && hoveredTarget.aptId === apt.id;
        const cardW = 192;
        const cardH = 54;
        const cx = apt.x + (apt.w - cardW) / 2;
        const cy = topY + (apt.h - cardH) / 2;
        fillStrokeRect(cx, cy + 2, cardW, cardH, 14, '#E6D5C3', null, 0);
        fillStrokeRect(cx, cy, cardW, cardH, 14, isHover ? PALETTE.butter : '#FFFDF9', PALETTE.choco, isHover ? 2 : 1.6);

        ctx.fillStyle = PALETTE.choco;
        ctx.font = '800 12px Nunito, "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🔒 Mở khóa phòng ${apt.code}`, cx + cardW / 2, cy + 19);
        ctx.fillStyle = PALETTE.chocoSoft;
        ctx.font = '800 11px Nunito, sans-serif';
        ctx.fillText(`🪙 ${apt.unlockCost} xu`, cx + cardW / 2, cy + 38);
        return;
      }

      if (apt.balconyW > 0) drawGlassBalcony(apt, time);
      drawWindow(apt.x + 86, topY + 36, 66, 46, apt.accent, apt.floor >= 3);
      drawHangingLamp(apt.x + (apt.w - apt.balconyW) / 2, topY + 2, apt.tier === 'luxury');
      drawRoomHeaderBar(apt, r);

      // Vẽ các món nội thất đã lắp
      if ((r.furniture.bed || 0) > 0) drawBed(apt.slots[0].x, fy - 8, apt.accent, r.furniture.bed);
      if ((r.furniture.desk || 0) > 0) drawDesk(apt.slots[1].x, fy - 8, r.furniture.desk);
      if ((r.furniture.sofa || 0) > 0) drawSofa(apt.slots[2].x, fy - 8, apt.tier === 'luxury' ? PALETTE.lavender : PALETTE.peachMid, r.furniture.sofa);
      if ((r.furniture.wardrobe || 0) > 0) drawWardrobe(apt.slots[3].x, fy - 8, '#F4EAE0', r.furniture.wardrobe);
      if ((r.furniture.lamp || 0) > 0) drawPottedPlant(apt.x + 76, fy - 8, 22 + r.furniture.lamp * 3);
      if ((r.furniture.bookshelf || 0) > 0) {
        // Kệ sách treo tường gọn phía trên bàn học
        fillStrokeRect(apt.x + 18, topY + 42, 54, 16, 4, PALETTE.woodMid, PALETTE.choco, 1.3);
        const bc = [PALETTE.peach, PALETTE.sage, PALETTE.butter, PALETTE.lavender];
        for (let b = 0; b < Math.min(5, r.furniture.bookshelf + 2); b++) {
          fillStrokeRect(apt.x + 22 + b * 9, topY + 45, 7, 11, 1.5, bc[b % bc.length], PALETTE.choco, 0.9);
        }
      }

      if (!r.occupied) {
        const btnW = 128;
        const btnH = 26;
        const bx = apt.x + (apt.w - apt.balconyW - btnW) / 2;
        const by = topY + 40;
        const isHover = hoveredTarget?.type === 'invite' && hoveredTarget.aptId === apt.id;
        fillStrokeRect(bx, by, btnW, btnH, 13, isHover ? PALETTE.peach : '#FFFDF9', PALETTE.choco, 1.5);
        ctx.fillStyle = PALETTE.choco;
        ctx.font = '800 10.5px Nunito, "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`👋 Mời thuê · ${apt.inviteCost} xu`, bx + btnW / 2, by + btnH / 2 + 0.5);
      }

      if (isSelected) {
        ctx.save();
        ctx.strokeStyle = '#7FA574';
        ctx.lineWidth = 3;
        roundRect(apt.x + 2, topY + 2, apt.w - 4, apt.h - 4, 6);
        ctx.stroke();
        ctx.restore();
      }
    });
  }

  function drawRoomHeaderBar(apt, r) {
    const topY = apt.y + 8;
    const sat = getRoomSatisfaction(apt.id);
    const pending = Math.floor(r.pendingCoins || 0);

    fillStrokeRect(apt.x + 8, topY, 44, 18, 9, '#FFFDF9', PALETTE.choco, 1.3);
    ctx.fillStyle = PALETTE.choco;
    ctx.font = '800 9.5px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(apt.code, apt.x + 30, topY + 9.5);

    const pillText = r.occupied
      ? pending > 0
        ? `♥${sat}%  🪙${pending}`
        : `♥${sat}%  🪙${getRoomRentPerCycle(apt.id)}`
      : 'Phòng trống';
    const statW = r.occupied ? 88 : 68;
    fillStrokeRect(apt.x + 56, topY, statW, 18, 9, pending > 0 ? PALETTE.butter : 'rgba(255, 253, 249, 0.92)', PALETTE.choco, 1.1);
    ctx.fillStyle = PALETTE.choco;
    ctx.font = '800 9px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pillText, apt.x + 56 + statW / 2, topY + 9.5);

    if (r.occupied) {
      const barW = 46;
      const barH = 7;
      const barX = apt.x + apt.w - apt.balconyW - barW - 8;
      const barY = topY + 6;
      const ratio = Math.min(1, r.rentTimer / RENT_CYCLE_SEC);
      fillStrokeRect(barX, barY, barW, barH, 3.5, '#EFE6D8', 'rgba(92, 75, 67, 0.35)', 1);
      if (ratio > 0.02) {
        fillStrokeRect(barX + 1, barY + 1, Math.max(4, (barW - 2) * ratio), barH - 2, 2.5, PALETTE.sageMid, null, 0);
      }
    }
  }

  function drawBuildingGridDividers() {
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 2;
    for (let f = 1; f <= gameState.floorsCount; f++) {
      const fy = getFloorBottomY(f);
      ctx.beginPath();
      ctx.moveTo(WORLD.buildingX, fy);
      ctx.lineTo(WORLD.buildingX + WORLD.buildingW, fy);
      ctx.stroke();
    }
    const topY = getFloorTopY(gameState.floorsCount);
    const f1Bottom = getFloorBottomY(1);
    [WORLD.buildingX + WORLD.roomW, WORLD.shaftX + WORLD.shaftW + WORLD.roomW].forEach(vx => {
      ctx.beginPath();
      ctx.moveTo(vx, topY);
      ctx.lineTo(vx, f1Bottom);
      ctx.stroke();
    });
  }

  // ---------------- VẼ CƯ DÂN CHIBI & BONG BÓNG YÊU CẦU ----------------
  function getRequestBubbleRect(res) {
    return { x: res.x - 18, y: res.y - 82, w: 36, h: 28 };
  }

  function drawResident(res, time) {
    const baseY = res.y - 8;
    ctx.save();

    if (res.state === 'sleeping') {
      ctx.translate(res.x, baseY - 19);
      ctx.save();
      ctx.rotate(Math.PI / 2);
      fillStrokeRect(-7, -14, 14, 18, 6, res.outfit, PALETTE.choco, 1.5);
      ctx.restore();
      drawChibiHead(-14, -2, res, true);
      const zFloat = (time * 16) % 22;
      ctx.fillStyle = PALETTE.chocoSoft;
      ctx.font = '800 10px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.max(0.15, 1 - zFloat / 22);
      ctx.fillText('z', -2, -15 - zFloat * 0.7);
      ctx.restore();
    } else {
      const isSeated = res.state === 'sitting' || res.state === 'studying';
      const isWalking = res.state === 'walking';
      const bob = isWalking ? Math.abs(Math.sin(res.walkPhase)) * 2.4 : Math.sin(res.idlePhase) * 0.9;
      ctx.translate(res.x, baseY + (isSeated ? -9 : 0));

      if (!isSeated) {
        ctx.fillStyle = 'rgba(92, 75, 67, 0.16)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 9.5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const legSwing = isWalking ? Math.sin(res.walkPhase) * 4.8 : 0;
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      if (isSeated) {
        ctx.beginPath();
        ctx.moveTo(-4, -8);
        ctx.lineTo(-4 + res.facing * 5, -2);
        ctx.moveTo(4, -8);
        ctx.lineTo(4 + res.facing * 5, -2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-4, -10 - bob);
        ctx.lineTo(-4 - legSwing, -2);
        ctx.moveTo(4, -10 - bob);
        ctx.lineTo(4 + legSwing, -2);
        ctx.stroke();
      }

      ctx.fillStyle = res.outfit;
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-7, -22 - bob);
      ctx.lineTo(7, -22 - bob);
      ctx.quadraticCurveTo(9.5, -10 - bob, 7.5, -9 - bob);
      ctx.lineTo(-7.5, -9 - bob);
      ctx.quadraticCurveTo(-9.5, -10 - bob, -7, -22 - bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 2.4;
      if (res.state === 'watering') {
        ctx.beginPath();
        ctx.moveTo(-6, -19 - bob);
        ctx.lineTo(-9, -13 - bob);
        ctx.moveTo(6, -19 - bob);
        ctx.lineTo(11 * res.facing, -16 - bob);
        ctx.stroke();
        fillStrokeRect(res.facing > 0 ? 9 : -19, -20 - bob, 10, 7, 2.5, PALETTE.sage, PALETTE.choco, 1.2);
      } else {
        const armSwing = isWalking ? Math.sin(res.walkPhase) * 3.8 : 0;
        ctx.beginPath();
        ctx.moveTo(-6.5, -19 - bob);
        ctx.lineTo(-9.5, -12.5 - bob + armSwing);
        ctx.moveTo(6.5, -19 - bob);
        ctx.lineTo(9.5, -12.5 - bob - armSwing);
        ctx.stroke();
      }

      drawChibiHead(0, -32 - bob, res, false);
      if (res.bubble && !res.activeRequest) drawEmotionBubble(0, -54 - bob, res.bubble);
      ctx.restore();
    }

    // Bong bóng yêu cầu cư dân (nổi bật & bấm được)
    if (res.activeRequest) {
      const pulse = Math.sin(time * 4.5) * 2.5;
      const b = getRequestBubbleRect(res);
      ctx.save();
      fillStrokeRect(b.x, b.y + pulse, b.w, b.h, 12, PALETTE.butter, PALETTE.choco, 1.6);
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(res.activeRequest.icon, b.x + b.w / 2, b.y + b.h / 2 + pulse + 0.5);
      ctx.restore();
    }
  }

  function drawChibiHead(cx, cy, res, isSleeping) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = res.hairColor;
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.5;

    if (res.hairStyle === 'long') {
      roundRect(-12.5, -4, 25, 17, 8);
      ctx.fill();
      ctx.stroke();
    } else if (res.hairStyle === 'buns') {
      ctx.beginPath();
      ctx.arc(-10.5, -8.5, 5, 0, Math.PI * 2);
      ctx.arc(10.5, -8.5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (res.hairStyle === 'ponytail') {
      ctx.beginPath();
      ctx.ellipse(-11 * res.facing, -3, 5, 8, 0.3 * res.facing, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#FFEFE2';
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = res.hairColor;
    ctx.beginPath();
    ctx.arc(0, -2.5, 11.8, Math.PI * 1.04, Math.PI * -0.04);
    if (res.hairStyle === 'curly') {
      ctx.arc(5.5, -4, 4.2, 0, Math.PI);
      ctx.arc(0, -4, 4.2, 0, Math.PI);
      ctx.arc(-5.5, -4, 4.2, 0, Math.PI);
    } else {
      ctx.quadraticCurveTo(0, -1, -11.5, -3.5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (res.accessory === 'bow') {
      ctx.fillStyle = PALETTE.peachMid;
      ctx.beginPath();
      ctx.arc(6.5, -9.5, 3.4, 0, Math.PI * 2);
      ctx.arc(10.5, -7.5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (res.accessory === 'headband') {
      ctx.strokeStyle = '#FFFDF9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -2, 11, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
    } else if (res.accessory === 'beret') {
      ctx.fillStyle = PALETTE.peachMid;
      ctx.beginPath();
      ctx.ellipse(-2, -10.5, 10.5, 4.6, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (res.accessory === 'headphones') {
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -1, 12.2, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      ctx.fillStyle = PALETTE.butter;
      ctx.beginPath();
      ctx.arc(-11.5, 1, 3.2, 0, Math.PI * 2);
      ctx.arc(11.5, 1, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const lookX = isSleeping ? 0 : res.facing * 2;
    ctx.fillStyle = 'rgba(244, 152, 152, 0.58)';
    ctx.beginPath();
    ctx.ellipse(-5.2 + lookX, 3.3, 2.6, 1.6, 0, 0, Math.PI * 2);
    ctx.ellipse(5.2 + lookX, 3.3, 2.6, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.choco;
    ctx.fillStyle = PALETTE.choco;
    ctx.lineWidth = 1.3;
    if (isSleeping || res.isBlinking) {
      ctx.beginPath();
      ctx.arc(-3.8 + lookX, 1, 2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(3.8 + lookX, 1, 2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-3.8 + lookX, 1, 1.55, 0, Math.PI * 2);
      ctx.arc(3.8 + lookX, 1, 1.55, 0, Math.PI * 2);
      ctx.fill();
    }

    if (res.accessory === 'glasses') {
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(-3.8 + lookX, 1, 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(3.8 + lookX, 1, 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (!isSleeping) {
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(lookX, 3.2, 1.8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEmotionBubble(x, y, bubble) {
    const progress = bubble.age / bubble.duration;
    let alpha = 1;
    if (progress < 0.15) alpha = progress / 0.15;
    else if (progress > 0.8) alpha = (1 - progress) / 0.2;
    const floatY = -Math.sin(progress * Math.PI) * 5;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(x, y + floatY);
    fillStrokeRect(-12, -12, 24, 20, 9, '#FFFDF9', PALETTE.choco, 1.3);
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const icon = bubble.type === 'heart' ? '💗' : bubble.type === 'music' ? '🎵' : bubble.type === 'coffee' ? '☕' : bubble.type === 'book' ? '📖' : '🌸';
    ctx.fillText(icon, 0, -1.5);
    ctx.restore();
  }

  function drawEffects() {
    waterDrops.forEach(w => {
      const alpha = Math.max(0, 1 - w.age / w.maxAge);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#8CCCE6';
      ctx.beginPath();
      ctx.arc(w.x, w.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    sparkles.forEach(s => {
      const alpha = Math.max(0, 1 - s.age / s.maxAge);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(s.x, s.y);
      ctx.fillStyle = s.color;
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 0.8;
      if (s.isStar) {
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          ctx.lineTo(Math.cos(a) * s.size, Math.sin(a) * s.size);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * s.size * 0.35, Math.sin(a + Math.PI / 4) * s.size * 0.35);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, s.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    floatingCoins.forEach(c => {
      const t = c.age / c.maxAge;
      const alpha = t < 0.7 ? 1 : (1 - t) / 0.3;
      const fy = c.y - t * 44;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = '800 11px Nunito, "Be Vietnam Pro", sans-serif';
      const w = Math.max(58, ctx.measureText(c.text).width + 18);
      fillStrokeRect(c.x - w / 2, fy - 11, w, 22, 11, PALETTE.butterSoft, PALETTE.choco, 1.3);
      ctx.fillStyle = PALETTE.choco;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.text, c.x, fy + 0.5);
      ctx.restore();
    });
  }

  // ---------------- DÒ VỊ TRÍ CLICK TRÊN CANVAS ----------------
  function hitTestWorld(wx, wy) {
    // 1. Bong bóng yêu cầu cư dân
    for (const res of residents) {
      if (!res.activeRequest) continue;
      const b = getRequestBubbleRect(res);
      if (wx >= b.x - 4 && wx <= b.x + b.w + 4 && wy >= b.y - 4 && wy <= b.y + b.h + 4) {
        return { type: 'request', resident: res };
      }
    }

    // 2. Nút Thăng Cấp / Xây Tầng Mới trên nóc
    const btn = getBuildFloorButtonRect();
    if (wx >= btn.x && wx <= btn.x + btn.w && wy >= btn.y && wy <= btn.y + btn.h) {
      return { type: 'buildFloor' };
    }

    // 3. Tầng trệt (T0) -> mở Modal Tiện Ích
    if (
      wx >= WORLD.buildingX &&
      wx <= WORLD.buildingX + WORLD.buildingW &&
      wy >= getFloorTopY(0) &&
      wy <= getFloorBottomY(0)
    ) {
      return { type: 'groundAmenities' };
    }

    // 4. Các căn hộ
    for (const apt of apartments) {
      if (wx < apt.x || wx > apt.x + apt.w || wy < apt.y || wy > apt.y + apt.h) continue;
      const r = gameState.rooms[apt.id];

      if (!r.unlocked) return { type: 'unlock', aptId: apt.id, apt };

      if (!r.occupied) {
        const btnW = 128;
        const btnH = 26;
        const bx = apt.x + (apt.w - apt.balconyW - btnW) / 2;
        const by = apt.y + 40;
        if (wx >= bx && wx <= bx + btnW && wy >= by && wy <= by + btnH) {
          return { type: 'invite', aptId: apt.id, apt };
        }
      }

      return { type: 'room', aptId: apt.id, apt };
    }

    return null;
  }

  // ---------------- TƯƠNG TÁC CHUỘT, PHÍM TẮT & MODALS ----------------
  function hasAnyModalOpen() {
    return Boolean(document.querySelector('.modal-backdrop:not(.hidden)'));
  }

  function activateHeaderTab(tabId) {
    dom.navTabs.forEach(t => t.classList.toggle('active', t.dataset.panelTab === tabId));

    if (tabId === 'level') {
      openLevelRoadmapModal();
    } else if (tabId === 'rooms') {
      openRoomsSummaryModal();
    } else if (tabId === 'furniture') {
      openRoomFurnitureModal(gameState.selectedRoomId);
    } else if (tabId === 'amenities') {
      openAmenitiesModal();
    } else if (tabId === 'bbq') {
      openBbqModal();
    } else if (tabId === 'contracts') {
      openContractsModal();
    } else if (tabId === 'orders') {
      openResidentRequestModal();
    } else if (tabId === 'residents') {
      openResidentsModal();
    } else if (tabId === 'overview') {
      camera.userMoved = false;
      fitBuildingOverview(false);
    }
  }

  function bindInteractions() {
    canvas.style.cursor = 'grab';

    canvas.addEventListener('pointerdown', e => {
      camera.isDragging = true;
      camera.dragMoved = 0;
      camera.dragStartX = e.clientX;
      camera.dragStartY = e.clientY;
      camera.camStartX = camera.targetX;
      camera.camStartY = camera.targetY;
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture?.(e.pointerId);
    });

    canvas.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (camera.isDragging) {
        const dist = Math.hypot(e.clientX - camera.dragStartX, e.clientY - camera.dragStartY);
        camera.dragMoved = Math.max(camera.dragMoved, dist);
        if (dist > 4) {
          camera.userMoved = true;
          camera.targetX = camera.camStartX - (e.clientX - camera.dragStartX) / camera.zoom;
          camera.targetY = camera.camStartY - (e.clientY - camera.dragStartY) / camera.zoom;
          clampCamera();
        }
        return;
      }

      const worldPt = screenToWorld(mx, my);
      hoveredTarget = hitTestWorld(worldPt.x, worldPt.y);
      canvas.style.cursor = hoveredTarget ? 'pointer' : 'grab';
    });

    canvas.addEventListener('pointerup', e => {
      if (!camera.isDragging) return;
      const wasClick = camera.dragMoved < 6;
      camera.isDragging = false;
      canvas.style.cursor = hoveredTarget ? 'pointer' : 'grab';

      if (wasClick) {
        const rect = canvas.getBoundingClientRect();
        const worldPt = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
        const hit = hitTestWorld(worldPt.x, worldPt.y);

        if (hit?.type === 'request') {
          openResidentRequestModal(hit.resident);
        } else if (hit?.type === 'buildFloor') {
          openLevelRoadmapModal();
        } else if (hit?.type === 'groundAmenities') {
          openAmenitiesModal();
        } else if (hit?.type === 'unlock' || hit?.type === 'invite') {
          gameState.selectedRoomId = hit.aptId;
          updateSelectionBar();
          openRoomActionModal(hit);
        } else if (hit?.type === 'room') {
          openRoomFurnitureModal(hit.aptId);
        }
      }
    });

    canvas.addEventListener('pointercancel', () => {
      camera.isDragging = false;
      canvas.style.cursor = 'grab';
    });

    canvas.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        camera.userMoved = true;
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const before = screenToWorld(mx, my);
        const factor = e.deltaY < 0 ? 1.1 : 0.91;
        camera.targetZoom = Math.max(camera.minZoom, Math.min(camera.maxZoom, camera.targetZoom * factor));
        camera.targetX = before.x - (mx - viewW / 2) / camera.targetZoom;
        camera.targetY = before.y - (my - viewH / 2) / camera.targetZoom;
        clampCamera();
      },
      { passive: false }
    );

    canvas.addEventListener('dblclick', () => {
      camera.userMoved = false;
      fitBuildingOverview(false);
    });

    // Zoom buttons
    dom.btnZoomIn?.addEventListener('click', e => {
      camera.userMoved = true;
      camera.targetZoom *= 1.15;
      clampCamera();
      e.currentTarget.blur();
    });
    dom.btnZoomOut?.addEventListener('click', e => {
      camera.userMoved = true;
      camera.targetZoom /= 1.15;
      clampCamera();
      e.currentTarget.blur();
    });
    dom.zoomPercent?.addEventListener('click', e => {
      camera.userMoved = false;
      fitBuildingOverview(false);
      e.currentTarget.blur();
    });

    // Selection bar
    dom.btnCollectDouble?.addEventListener('click', e => {
      triggerDoubleCollectForSelected();
      e.currentTarget.blur();
    });
    dom.btnCollectQuick?.addEventListener('click', e => {
      const earned = collectRoomRent(gameState.selectedRoomId, 1);
      if (earned > 0) showToast(`🪙 Thu nhanh +${earned} xu từ P.${gameState.selectedRoomId}`);
      e.currentTarget.blur();
    });
    dom.btnOpenRoomFurniture?.addEventListener('click', e => {
      openRoomFurnitureModal(gameState.selectedRoomId);
      e.currentTarget.blur();
    });
    dom.btnCollectAll?.addEventListener('click', e => {
      collectAllRent();
      e.currentTarget.blur();
    });

    // Header tabs
    dom.navTabs.forEach(tab => {
      tab.addEventListener('click', e => {
        activateHeaderTab(tab.dataset.panelTab);
        e.currentTarget.blur();
      });
    });

    // Lighting preview buttons inside Furniture Modal
    dom.lightingToggleGroup?.querySelectorAll('.light-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        previewLighting = btn.dataset.light;
        dom.lightingToggleGroup.querySelectorAll('.light-btn').forEach(b => b.classList.toggle('active', b === btn));
        renderFurniturePreviewCanvas();
      });
    });

    // Modal close buttons
    dom.btnCloseRoomAction?.addEventListener('click', closeRoomActionModal);
    dom.btnCancelRoomAction?.addEventListener('click', closeRoomActionModal);
    dom.btnConfirmRoomAction?.addEventListener('click', confirmRoomAction);
    dom.roomActionModal?.addEventListener('click', e => { if (e.target === dom.roomActionModal) closeRoomActionModal(); });

    dom.btnCloseLevelModal?.addEventListener('click', closeLevelRoadmapModal);
    dom.levelModal?.addEventListener('click', e => { if (e.target === dom.levelModal) closeLevelRoadmapModal(); });

    dom.btnCloseFurnModal?.addEventListener('click', closeRoomFurnitureModal);
    dom.furnModal?.addEventListener('click', e => { if (e.target === dom.furnModal) closeRoomFurnitureModal(); });

    dom.btnCloseAmenitiesModal?.addEventListener('click', closeAmenitiesModal);
    dom.amenitiesModal?.addEventListener('click', e => { if (e.target === dom.amenitiesModal) closeAmenitiesModal(); });

    dom.btnCloseRequestModal?.addEventListener('click', closeResidentRequestModal);
    dom.requestModal?.addEventListener('click', e => { if (e.target === dom.requestModal) closeResidentRequestModal(); });
    dom.btnReqDecline?.addEventListener('click', () => handleRequestAction(1));
    dom.btnReqSwap?.addEventListener('click', () => handleRequestAction(2));
    dom.btnReqSolve?.addEventListener('click', () => handleRequestAction(3));
    dom.btnReqGoRoom?.addEventListener('click', () => handleRequestAction(4));

    dom.btnCloseRoomsModal?.addEventListener('click', closeRoomsSummaryModal);
    dom.roomsModal?.addEventListener('click', e => { if (e.target === dom.roomsModal) closeRoomsSummaryModal(); });

    dom.btnCloseBbqModal?.addEventListener('click', closeBbqModal);
    dom.bbqModal?.addEventListener('click', e => { if (e.target === dom.bbqModal) closeBbqModal(); });

    dom.btnCloseContractsModal?.addEventListener('click', closeContractsModal);
    dom.contractsModal?.addEventListener('click', e => { if (e.target === dom.contractsModal) closeContractsModal(); });

    dom.btnCloseResidentsModal?.addEventListener('click', closeResidentsModal);
    dom.residentsModal?.addEventListener('click', e => { if (e.target === dom.residentsModal) closeResidentsModal(); });

    dom.btnCloseSpecialExam?.addEventListener('click', closeSpecialExam);
    dom.examModal?.addEventListener('click', e => { if (e.target === dom.examModal) closeSpecialExam(); });

    // Global keyboard shortcuts
    window.addEventListener('keydown', e => {
      // 1. Modal Thi Đặc Biệt
      if (examState.open) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeSpecialExam();
          return;
        }
        const inExamInput = document.activeElement?.id === 'examAnswerInput';
        if (e.key.toLowerCase() === 'm' && (!inExamInput || e.altKey || e.ctrlKey)) {
          e.preventDefault();
          const w = examState.words[examState.index];
          if (w) window.SRSApp?.speak?.(w.word, 1.0);
        }
        return;
      }

      // 2. Modal Yêu Cầu Cư Dân (1-4, Esc)
      if (!dom.requestModal?.classList.contains('hidden')) {
        if (e.key === 'Escape') { e.preventDefault(); closeResidentRequestModal(); }
        else if (['1', '2', '3', '4'].includes(e.key)) { e.preventDefault(); handleRequestAction(Number(e.key)); }
        return;
      }

      // 3. Các modal khác đóng bằng Esc
      if (!dom.roomActionModal?.classList.contains('hidden')) {
        if (e.key === 'Escape') closeRoomActionModal();
        else if (e.key === 'Enter' && !dom.btnConfirmRoomAction.disabled) confirmRoomAction();
        return;
      }
      if (!dom.levelModal?.classList.contains('hidden')) {
        if (e.key === 'Escape') closeLevelRoadmapModal();
        return;
      }
      if (!dom.furnModal?.classList.contains('hidden')) {
        if (e.key === 'Escape') closeRoomFurnitureModal();
        return;
      }
      if (!dom.amenitiesModal?.classList.contains('hidden')) {
        if (e.key === 'Escape') closeAmenitiesModal();
        return;
      }
      if (!dom.roomsModal?.classList.contains('hidden')) {
        if (e.key === 'Escape') closeRoomsSummaryModal();
        return;
      }
      if (!dom.bbqModal?.classList.contains('hidden')) {
        if (e.key === 'Escape') closeBbqModal();
        return;
      }
      if (!dom.contractsModal?.classList.contains('hidden')) {
        if (e.key === 'Escape') closeContractsModal();
        return;
      }
      if (!dom.residentsModal?.classList.contains('hidden')) {
        if (e.key === 'Escape') closeResidentsModal();
        return;
      }

      if (hasAnyModalOpen() || window.SRSApp?.isChallengeOpen?.()) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space') {
        e.preventDefault();
        triggerDoubleCollectForSelected();
        return;
      }

      if (e.key.toLowerCase() === 'e') {
        e.preventDefault();
        const earned = collectRoomRent(gameState.selectedRoomId, 1);
        if (earned > 0) showToast(`🪙 Thu nhanh +${earned} xu từ P.${gameState.selectedRoomId}`);
        return;
      }

      if (['0', '2', '3', '4', '5', '6', '7', '8', '9'].includes(e.key)) {
        const btn = document.querySelector(`.nav-tab[data-hotkey="${e.key}"]`);
        if (btn) {
          e.preventDefault();
          activateHeaderTab(btn.dataset.panelTab);
        }
      }
    });

    window.addEventListener('srs:wordReviewed', e => {
      const rating = e.detail?.rating || 3;
      const awake = residents.filter(r => r.state !== 'sleeping');
      if (awake.length) {
        triggerBubble(awake[Math.floor(Math.random() * awake.length)], rating >= 3 ? 'heart' : 'coffee', 3.4);
      }
      if (!dom.levelModal?.classList.contains('hidden')) {
        renderLevelRoadmapModal();
      }
    });
  }

  // ---------------- VÒNG LẶP 60FPS ----------------
  let lastTime = performance.now();

  function update(dt) {
    const lerp = 1 - Math.exp(-11 * dt);
    camera.x += (camera.targetX - camera.x) * lerp;
    camera.y += (camera.targetY - camera.y) * lerp;
    camera.zoom += (camera.targetZoom - camera.zoom) * lerp;
    updateZoomReadout();

    const targetElevY = getFloorBottomY(elevator.targetFloor);
    const elevDiff = targetElevY - elevator.y;
    if (Math.abs(elevDiff) < 1.5) {
      elevator.y = targetElevY;
      elevator.waitTimer -= dt;
      if (elevator.waitTimer <= 0) {
        elevator.waitTimer = 2.5 + Math.random() * 2.5;
        elevator.targetFloor = Math.floor(Math.random() * (gameState.floorsCount + 1));
      }
    } else {
      elevator.y += Math.sign(elevDiff) * Math.min(Math.abs(elevDiff), 72 * dt);
    }

    clouds.forEach(c => {
      c.x += c.speed * dt;
      if (c.x > WORLD.width + 200) c.x = -180;
    });

    puffTimer -= dt;
    if (puffTimer <= 0) {
      puffTimer = 1.05;
      chimneyPuffs.push({
        x: WORLD.buildingX + WORLD.buildingW - 151,
        y: getFloorTopY(gameState.floorsCount) - 104,
        r: 6,
        age: 0,
        maxAge: 3.4
      });
    }
    for (let i = chimneyPuffs.length - 1; i >= 0; i--) {
      const p = chimneyPuffs[i];
      p.age += dt;
      p.y -= 15 * dt;
      p.x += Math.sin(p.age * 2) * 5 * dt + 4 * dt;
      p.r += 3 * dt;
      if (p.age >= p.maxAge) chimneyPuffs.splice(i, 1);
    }

    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 120 * dt;
      if (s.age >= s.maxAge) sparkles.splice(i, 1);
    }

    for (let i = floatingCoins.length - 1; i >= 0; i--) {
      floatingCoins[i].age += dt;
      if (floatingCoins[i].age >= floatingCoins[i].maxAge) floatingCoins.splice(i, 1);
    }

    for (let i = waterDrops.length - 1; i >= 0; i--) {
      const w = waterDrops[i];
      w.age += dt;
      w.y += w.vy * dt;
      if (w.age >= w.maxAge) waterDrops.splice(i, 1);
    }

    updateRentTimers(dt);
    updateResidents(dt);
  }

  function render(time) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.translate(viewW / 2, viewH / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    drawSkyAndGround(time);
    drawBuildingShellAndRoof(time);
    drawGroundFloor();
    drawApartments(time);
    drawShaftAndElevator();
    drawBuildingGridDividers();

    const sortedResidents = [...residents].sort((a, b) => a.y - b.y);
    sortedResidents.forEach(res => drawResident(res, time));
    drawEffects();

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render(now / 1000);
    requestAnimationFrame(loop);
  }

  // ---------------- KHỞI CHẠY ----------------
  loadGameState();
  rebuildApartmentsLayout();
  syncResidentsWithState();
  renderFloorRail();
  updateHud();
  syncCanvasSize(true);
  window.addEventListener('resize', () => syncCanvasSize(false));
  bindInteractions();

  window.ApartmentGame = {
    getState: () => gameState,
    getApartments: () => apartments,
    getResidents: () => residents,
    openLevelRoadmapModal,
    openRoomFurnitureModal,
    openAmenitiesModal,
    openResidentRequestModal,
    focusFloor,
    focusRoom,
    fitBuildingOverview,
    collectAllRent
  };

  requestAnimationFrame(loop);
})();
Structuring room management data

(() => {
  'use strict';

  const canvas = document.getElementById('apartmentCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  window.SRSApp?.hidePlaceholder?.();

  const GAME_STORAGE_KEY = 'cozy_apartment_sim_v1';
  const RENT_CYCLE_SEC = 30;
  const MAX_FURNITURE_LEVEL = 3;

  // ---------------- BẢNG MÀU COZY PASTEL ----------------
  const PALETTE = {
    choco: '#5C4B43',
    chocoSoft: '#8C7A70',
    sage: '#A8C69F',
    sageLight: '#CBE0C4',
    sageDark: '#86A97C',
    peach: '#F4C2C2',
    peachLight: '#FADADA',
    peachDark: '#DFA2A2',
    cream: '#FDF8F0',
    creamWarm: '#F5EBDC',
    woodLight: '#E5CFAF',
    woodMid: '#D4B58D',
    woodDark: '#B99268',
    roofMain: '#E9B7B0',
    glass: '#E6F2F2',
    glassHighlight: 'rgba(255, 255, 255, 0.65)',
    grassMain: '#A8C69F',
    soil: '#DFCBB6',
    warmGlow: 'rgba(255, 232, 178, 0.42)',
    gold: '#F0C56E',
    goldLight: '#FFE7A8'
  };

  // ---------------- CẤU TRÚC KIẾN TRÚC TÒA NHÀ 3 TẦNG ----------------
  const WORLD = {
    width: 1240,
    height: 660,
    groundY: 576,
    floorH: 150,
    buildingX: 250,
    buildingW: 840,
    stairX: 620,
    stairW: 100
  };

  const FLOOR_Y = [
    WORLD.groundY,
    WORLD.groundY - WORLD.floorH,
    WORLD.groundY - WORLD.floorH * 2
  ];

  const STAIRS = {
    f0BottomX: WORLD.stairX + 18,
    f1LandingX: WORLD.stairX + WORLD.stairW - 18,
    f2TopX: WORLD.stairX + 18
  };

  const FURNITURE_META = {
    bed: { name: 'Giường ngủ', icon: '🛏️', comfort: [0, 15, 30, 50] },
    desk: { name: 'Bàn làm việc', icon: '💻', comfort: [0, 12, 26, 45] },
    sofa: { name: 'Sofa thư giãn', icon: '🛋️', comfort: [0, 14, 28, 48] },
    fridge: { name: 'Tủ lạnh mini', icon: '🧊', comfort: [0, 10, 22, 40] }
  };

  const APARTMENTS = [
    {
      id: '201',
      label: '201',
      floor: 1,
      side: 'left',
      x: WORLD.buildingX,
      y: FLOOR_Y[1] - WORLD.floorH,
      w: WORLD.stairX - WORLD.buildingX,
      h: WORLD.floorH,
      wallColor: '#FBF7EE',
      wainscot: '#DCE8D6',
      accent: '#A8C69F',
      bedBlanket: '#A8C69F',
      sofaColor: '#F4C2C2',
      fridgeColor: '#F5EFE4',
      rugColor: '#F4DFD5',
      unlockCost: 0,
      inviteCost: 0,
      candidateId: 'mochi'
    },
    {
      id: '202',
      label: '202',
      floor: 1,
      side: 'right',
      x: WORLD.stairX + WORLD.stairW,
      y: FLOOR_Y[1] - WORLD.floorH,
      w: WORLD.buildingX + WORLD.buildingW - (WORLD.stairX + WORLD.stairW),
      h: WORLD.floorH,
      wallColor: '#FDF6F3',
      wainscot: '#F4DFDC',
      accent: '#F4C2C2',
      bedBlanket: '#F4C2C2',
      sofaColor: '#BDD4B6',
      fridgeColor: '#E5EFE8',
      rugColor: '#E6EFE2',
      unlockCost: 0,
      inviteCost: 80,
      candidateId: 'bo'
    },
    {
      id: '301',
      label: '301',
      floor: 2,
      side: 'left',
      x: WORLD.buildingX,
      y: FLOOR_Y[2] - WORLD.floorH,
      w: WORLD.stairX - WORLD.buildingX,
      h: WORLD.floorH,
      wallColor: '#FCF8EC',
      wainscot: '#EFE3CD',
      accent: '#E9C89B',
      bedBlanket: '#EBCFA6',
      sofaColor: '#EFC2C2',
      fridgeColor: '#E6EFE1',
      rugColor: '#EAE0CE',
      unlockCost: 140,
      inviteCost: 100,
      candidateId: 'sua'
    },
    {
      id: '302',
      label: '302',
      floor: 2,
      side: 'right',
      x: WORLD.stairX + WORLD.stairW,
      y: FLOOR_Y[2] - WORLD.floorH,
      w: WORLD.buildingX + WORLD.buildingW - (WORLD.stairX + WORLD.stairW),
      h: WORLD.floorH,
      wallColor: '#F8FAF8',
      wainscot: '#DDE8E4',
      accent: '#B6D0C8',
      bedBlanket: '#C2D8D2',
      sofaColor: '#F2D8B8',
      fridgeColor: '#F7E3E3',
      rugColor: '#EFE4D8',
      unlockCost: 240,
      inviteCost: 120,
      candidateId: 'com'
    }
  ];

  const SPOTS = [];
  APARTMENTS.forEach(apt => {
    const fy = FLOOR_Y[apt.floor];
    if (apt.side === 'left') {
      apt.layout = {
        bedX: apt.x + 18,
        deskX: apt.x + 128,
        sofaX: apt.x + 218,
        fridgeX: apt.x + 312,
        windowX: apt.x + 126
      };
    } else {
      apt.layout = {
        fridgeX: apt.x + 18,
        sofaX: apt.x + 76,
        deskX: apt.x + 174,
        bedX: apt.x + 266,
        windowX: apt.x + 170
      };
    }

    apt.slots = [
      { key: 'bed', x: apt.layout.bedX, y: fy - 52, w: 88, h: 44 },
      { key: 'desk', x: apt.layout.deskX, y: fy - 58, w: 64, h: 50 },
      { key: 'sofa', x: apt.layout.sofaX, y: fy - 46, w: 76, h: 38 },
      { key: 'fridge', x: apt.layout.fridgeX, y: fy - 80, w: 38, h: 72 }
    ];

    SPOTS.push(
      {
        id: `bed_${apt.id}`,
        type: 'bed',
        aptId: apt.id,
        floor: apt.floor,
        x: apt.layout.bedX + 44,
        y: fy,
        facing: apt.side === 'left' ? 1 : -1,
        occupiedBy: null
      },
      {
        id: `sofa_${apt.id}`,
        type: 'sofa',
        aptId: apt.id,
        floor: apt.floor,
        x: apt.layout.sofaX + 38,
        y: fy,
        facing: apt.side === 'left' ? -1 : 1,
        occupiedBy: null
      }
    );
  });

  SPOTS.push(
    { id: 'lobby_sofa', type: 'sofa', aptId: 'lobby', floor: 0, x: WORLD.buildingX + 86, y: FLOOR_Y[0], facing: 1, occupiedBy: null },
    { id: 'lounge_sofa', type: 'sofa', aptId: 'lounge', floor: 0, x: WORLD.stairX + WORLD.stairW + 176, y: FLOOR_Y[0], facing: -1, occupiedBy: null },
    { id: 'garden_bench', type: 'sofa', aptId: 'garden', floor: 0, x: 132, y: FLOOR_Y[0], facing: 1, occupiedBy: null }
  );

  // ---------------- TRẠNG THÁI KINH TẾ & LƯU TRỮ ----------------
  function createDefaultGameState() {
    return {
      coins: 100,
      rooms: {
        '201': { unlocked: true, occupied: true, rentTimer: 0, satisfactionBonus: 0, furniture: { bed: 1, desk: 0, sofa: 1, fridge: 0 } },
        '202': { unlocked: true, occupied: false, rentTimer: 0, satisfactionBonus: 0, furniture: { bed: 1, desk: 0, sofa: 0, fridge: 0 } },
        '301': { unlocked: false, occupied: false, rentTimer: 0, satisfactionBonus: 0, furniture: { bed: 0, desk: 0, sofa: 0, fridge: 0 } },
        '302': { unlocked: false, occupied: false, rentTimer: 0, satisfactionBonus: 0, furniture: { bed: 0, desk: 0, sofa: 0, fridge: 0 } }
      }
    };
  }

  let gameState = createDefaultGameState();

  function loadGameState() {
    try {
      const raw = localStorage.getItem(GAME_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.coins === 'number' && parsed.rooms) {
        gameState = createDefaultGameState();
        gameState.coins = parsed.coins;
        for (const id of Object.keys(gameState.rooms)) {
          if (parsed.rooms[id]) {
            gameState.rooms[id] = {
              ...gameState.rooms[id],
              ...parsed.rooms[id],
              furniture: {
                ...gameState.rooms[id].furniture,
                ...(parsed.rooms[id].furniture || {})
              }
            };
          }
        }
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

  function getRoomComfort(aptId) {
    const r = gameState.rooms[aptId];
    if (!r) return 0;
    return Object.entries(r.furniture).reduce((sum, [key, lv]) => {
      const table = FURNITURE_META[key]?.comfort || [0, 10, 20, 35];
      return sum + (table[Math.min(MAX_FURNITURE_LEVEL, lv)] || 0);
    }, 0);
  }

  function getRoomSatisfaction(aptId) {
    const r = gameState.rooms[aptId];
    if (!r) return 0;
    const comfort = getRoomComfort(aptId);
    const installedCount = Object.values(r.furniture).filter(lv => lv > 0).length;
    const raw = 52 + Math.round(comfort * 0.24) + installedCount * 3 + Math.round(r.satisfactionBonus || 0);
    return Math.max(50, Math.min(100, raw));
  }

  function getRoomRent(aptId) {
    const r = gameState.rooms[aptId];
    if (!r) return 0;
    const totalLevels = Object.values(r.furniture).reduce((a, b) => a + b, 0);
    const sat = getRoomSatisfaction(aptId);
    return Math.round((12 + totalLevels * 10) * (0.75 + sat / 200));
  }

  const hudCoinsEl = document.getElementById('hudCoins');
  function updateCoinsHud() {
    if (hudCoinsEl) hudCoinsEl.textContent = Math.floor(gameState.coins);
  }

  // ---------------- HIỆU ỨNG HẠT LẤP LÁNH & ĐỒNG XU BAY ----------------
  const sparkles = [];
  const floatingCoins = [];

  function spawnSparkles(wx, wy, count = 20) {
    const colors = ['#FFE28A', '#F4C2C2', '#A8C69F', '#FFFDF9', '#F2C777'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 35 + Math.random() * 85;
      sparkles.push({
        x: wx + (Math.random() - 0.5) * 26,
        y: wy + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        size: 3.5 + Math.random() * 4.5,
        color: colors[i % colors.length],
        age: 0,
        maxAge: 0.75 + Math.random() * 0.55,
        isStar: i % 2 === 0
      });
    }
  }

  function spawnFloatingCoin(wx, wy, amount) {
    floatingCoins.push({
      x: wx,
      y: wy,
      amount,
      age: 0,
      maxAge: 1.9
    });
  }

  // ---------------- CAMERA (PAN & ZOOM) ----------------
  const camera = {
    x: WORLD.width / 2,
    y: WORLD.height / 2 - 8,
    zoom: 1,
    targetX: WORLD.width / 2,
    targetY: WORLD.height / 2 - 8,
    targetZoom: 1,
    minZoom: 0.65,
    maxZoom: 1.85,
    isDragging: false,
    dragMoved: 0,
    dragStartX: 0,
    dragStartY: 0,
    camStartX: 0,
    camStartY: 0,
    userMoved: false
  };

  let viewW = 900;
  let viewH = 450;
  let dpr = 1;
  const uiButtons = [];
  let hoveredTarget = null;

  function clampCamera() {
    camera.targetX = Math.max(240, Math.min(WORLD.width - 240, camera.targetX));
    camera.targetY = Math.max(140, Math.min(WORLD.height - 140, camera.targetY));
    camera.targetZoom = Math.max(camera.minZoom, Math.min(camera.maxZoom, camera.targetZoom));
  }

  function fitCameraToScreen(instant = false) {
    const fitX = (viewW - 36) / WORLD.width;
    const fitY = (viewH - 28) / WORLD.height;
    camera.targetZoom = Math.max(camera.minZoom, Math.min(1.18, Math.min(fitX, fitY)));
    camera.targetX = WORLD.width / 2;
    camera.targetY = WORLD.height / 2 - 4;
    if (instant) {
      camera.zoom = camera.targetZoom;
      camera.x = camera.targetX;
      camera.y = camera.targetY;
    }
  }

  function syncCanvasSize(firstRun = false) {
    const rect = canvas.parentElement.getBoundingClientRect();
    viewW = Math.max(320, rect.width);
    viewH = Math.max(220, rect.height);
    dpr = window.devicePixelRatio || 1;
    const tw = Math.floor(viewW * dpr);
    const th = Math.floor(viewH * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    if (firstRun || !camera.userMoved) fitCameraToScreen(firstRun);
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - viewW / 2) / camera.zoom + camera.x,
      y: (sy - viewH / 2) / camera.zoom + camera.y
    };
  }

  // ---------------- MÂY, KHÓI & NHÂN VẬT CHIBI ----------------
  const clouds = [
    { x: 140, y: 74, s: 1.0, speed: 6 },
    { x: 520, y: 52, s: 0.85, speed: 4.5 },
    { x: 960, y: 82, s: 1.15, speed: 5.2 }
  ];
  const chimneyPuffs = [];
  let puffTimer = 0;

  const RESIDENT_PROFILES = [
    { id: 'mochi', name: 'Mochi', role: 'Họa sĩ minh họa', homeApt: '201', startFloor: 1, startX: 355, hairColor: '#6E4E3D', hairStyle: 'bob', outfit: '#A8C69F', accessory: 'bow', speed: 58 },
    { id: 'bo', name: 'Bơ', role: 'Sinh viên thiết kế', homeApt: '202', startFloor: 1, startX: 860, hairColor: '#C9965B', hairStyle: 'short', outfit: '#F5E4C3', accessory: 'none', speed: 62 },
    { id: 'sua', name: 'Sữa', role: 'Thợ làm bánh', homeApt: '301', startFloor: 2, startX: 430, hairColor: '#7A5442', hairStyle: 'buns', outfit: '#F4C2C2', accessory: 'none', speed: 55 },
    { id: 'com', name: 'Cốm', role: 'Biên tập viên', homeApt: '302', startFloor: 2, startX: 900, hairColor: '#543D33', hairStyle: 'curly', outfit: '#BFD7D0', accessory: 'glasses', speed: 54 },
    { id: 'lina', name: 'Lina', role: 'Lễ tân tòa nhà', homeApt: 'lobby', startFloor: 0, startX: 470, hairColor: '#5C4236', hairStyle: 'long', outfit: '#9BBF92', accessory: 'headband', speed: 60 },
    { id: 'gao', name: 'Gạo', role: 'Chăm sóc sân vườn', homeApt: 'garden', startFloor: 0, startX: 165, hairColor: '#8B624B', hairStyle: 'short', outfit: '#EBC8B2', accessory: 'beret', speed: 56 }
  ];

  const EMOTIONS = ['heart', 'music', 'coffee'];
  let residents = [];

  function createResidentEntity(profile, idx, spawnAtEntrance = false) {
    return {
      ...profile,
      x: spawnAtEntrance ? 140 : profile.startX,
      y: spawnAtEntrance ? FLOOR_Y[0] : FLOOR_Y[profile.startFloor],
      floor: spawnAtEntrance ? 0 : profile.startFloor,
      facing: idx % 2 === 0 ? 1 : -1,
      state: 'idle',
      stateTimer: 1.2 + idx * 0.5,
      walkPhase: idx * 1.1,
      idlePhase: idx * 0.9,
      blinkTimer: 2 + Math.random() * 3,
      isBlinking: false,
      waypoints: [],
      pendingAction: null,
      activeSpot: null,
      bubble: null,
      bubbleCooldown: 3 + Math.random() * 6
    };
  }

  function initResidentsFromState() {
    residents = [];
    RESIDENT_PROFILES.forEach((profile, idx) => {
      const isGroundStaff = profile.homeApt === 'lobby' || profile.homeApt === 'garden';
      const room = gameState.rooms[profile.homeApt];
      if (isGroundStaff || (room && room.unlocked && room.occupied)) {
        residents.push(createResidentEntity(profile, idx, false));
      }
    });
  }

  function spawnInvitedResident(apt) {
    const profile = RESIDENT_PROFILES.find(p => p.id === apt.candidateId);
    if (!profile || residents.some(r => r.id === profile.id)) return;
    const entity = createResidentEntity(profile, residents.length, true);
    const roomCenterX = apt.x + apt.w / 2;
    entity.waypoints = buildPath(0, entity.x, apt.floor, roomCenterX);
    entity.pendingAction = { state: 'idle', duration: 3 };
    entity.state = 'walking';
    triggerBubble(entity, 'heart', 4.5);
    residents.push(entity);
  }

  function releaseSpot(res) {
    if (res.activeSpot) {
      if (res.activeSpot.occupiedBy === res.id) res.activeSpot.occupiedBy = null;
      res.activeSpot = null;
    }
  }

  function isSpotUsable(spot) {
    if (spot.aptId === 'lobby' || spot.aptId === 'lounge' || spot.aptId === 'garden') return true;
    const room = gameState.rooms[spot.aptId];
    if (!room || !room.unlocked) return false;
    return (room.furniture[spot.type] || 0) >= 1;
  }

  function buildPath(fromFloor, fromX, toFloor, toX) {
    const path = [];
    let curFloor = fromFloor;
    while (curFloor !== toFloor) {
      if (curFloor < toFloor) {
        if (curFloor === 0) {
          path.push({ x: STAIRS.f0BottomX, y: FLOOR_Y[0], floor: 0, onStairs: false });
          path.push({ x: STAIRS.f1LandingX, y: FLOOR_Y[1], floor: 1, onStairs: true });
          curFloor = 1;
        } else if (curFloor === 1) {
          path.push({ x: STAIRS.f1LandingX, y: FLOOR_Y[1], floor: 1, onStairs: false });
          path.push({ x: STAIRS.f2TopX, y: FLOOR_Y[2], floor: 2, onStairs: true });
          curFloor = 2;
        }
      } else {
        if (curFloor === 2) {
          path.push({ x: STAIRS.f2TopX, y: FLOOR_Y[2], floor: 2, onStairs: false });
          path.push({ x: STAIRS.f1LandingX, y: FLOOR_Y[1], floor: 1, onStairs: true });
          curFloor = 1;
        } else if (curFloor === 1) {
          path.push({ x: STAIRS.f1LandingX, y: FLOOR_Y[1], floor: 1, onStairs: false });
          path.push({ x: STAIRS.f0BottomX, y: FLOOR_Y[0], floor: 0, onStairs: true });
          curFloor = 0;
        }
      }
    }
    path.push({ x: toX, y: FLOOR_Y[toFloor], floor: toFloor, onStairs: false });
    return path;
  }

  function triggerBubble(res, type = null, duration = 3.2) {
    res.bubble = {
      type: type || EMOTIONS[Math.floor(Math.random() * EMOTIONS.length)],
      age: 0,
      duration
    };
  }

  function chooseNextBehavior(res) {
    releaseSpot(res);
    const roll = Math.random();

    if (roll < 0.22) {
      const homeBed = SPOTS.find(s => s.type === 'bed' && s.aptId === res.homeApt && !s.occupiedBy && isSpotUsable(s));
      const anyBed = SPOTS.filter(s => s.type === 'bed' && !s.occupiedBy && isSpotUsable(s));
      const chosen = homeBed || (anyBed.length ? anyBed[Math.floor(Math.random() * anyBed.length)] : null);
      if (chosen) {
        chosen.occupiedBy = res.id;
        res.activeSpot = chosen;
        res.waypoints = buildPath(res.floor, res.x, chosen.floor, chosen.x);
        res.pendingAction = { state: 'sleeping', duration: 6 + Math.random() * 5, facing: chosen.facing };
        res.state = 'walking';
        return;
      }
    }

    if (roll < 0.52) {
      const freeSofas = SPOTS.filter(s => s.type === 'sofa' && !s.occupiedBy && isSpotUsable(s));
      if (freeSofas.length > 0) {
        const preferred = freeSofas.filter(s => s.aptId === res.homeApt || s.floor === 0);
        const pool = preferred.length ? preferred : freeSofas;
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        chosen.occupiedBy = res.id;
        res.activeSpot = chosen;
        res.waypoints = buildPath(res.floor, res.x, chosen.floor, chosen.x);
        res.pendingAction = { state: 'sitting', duration: 5 + Math.random() * 5, facing: chosen.facing };
        res.state = 'walking';
        return;
      }
    }

    if (roll < 0.80) {
      const unlockedApts = APARTMENTS.filter(a => gameState.rooms[a.id]?.unlocked);
      if (Math.random() < 0.45 || unlockedApts.length === 0) {
        const targetX = 75 + Math.random() * 980;
        res.waypoints = buildPath(res.floor, res.x, 0, targetX);
      } else {
        const apt = unlockedApts[Math.floor(Math.random() * unlockedApts.length)];
        const targetX = apt.x + 35 + Math.random() * (apt.w - 70);
        res.waypoints = buildPath(res.floor, res.x, apt.floor, targetX);
      }
      res.pendingAction = { state: 'idle', duration: 2.5 + Math.random() * 3.5 };
      res.state = 'walking';
      return;
    }

    res.state = 'idle';
    res.stateTimer = 2.6 + Math.random() * 2.8;
  }

  function updateResidents(dt) {
    residents.forEach(res => {
      res.blinkTimer -= dt;
      if (res.blinkTimer <= 0) {
        res.isBlinking = !res.isBlinking;
        res.blinkTimer = res.isBlinking ? 0.13 : 2.4 + Math.random() * 3.2;
      }

      if (res.bubble) {
        res.bubble.age += dt;
        if (res.bubble.age >= res.bubble.duration) res.bubble = null;
      } else if (res.state !== 'sleeping') {
        res.bubbleCooldown -= dt;
        if (res.bubbleCooldown <= 0) {
          triggerBubble(res);
          res.bubbleCooldown = 7 + Math.random() * 9;
        }
      }

      if (res.state === 'walking' && res.waypoints.length > 0) {
        const wp = res.waypoints[0];
        const dx = wp.x - res.x;
        const dy = wp.y - res.y;
        const dist = Math.hypot(dx, dy);
        const step = (wp.onStairs ? res.speed * 0.78 : res.speed) * dt;

        if (Math.abs(dx) > 0.5) res.facing = dx >= 0 ? 1 : -1;

        if (dist <= step) {
          res.x = wp.x;
          res.y = wp.y;
          res.floor = wp.floor;
          res.waypoints.shift();
          if (res.waypoints.length === 0) {
            const next = res.pendingAction || { state: 'idle', duration: 3 };
            res.state = next.state;
            res.stateTimer = next.duration;
            if (next.facing) res.facing = next.facing;
            res.pendingAction = null;
            if (res.state === 'sitting' && Math.random() < 0.65) {
              triggerBubble(res, Math.random() < 0.5 ? 'coffee' : 'music', 3.4);
            }
          }
        } else {
          res.x += (dx / dist) * step;
          res.y += (dy / dist) * step;
          res.walkPhase += dt * 11;
        }
      } else {
        res.idlePhase += dt * 3.2;
        res.stateTimer -= dt;
        if (res.stateTimer <= 0) chooseNextBehavior(res);
      }
    });
  }

  // ---------------- CẬP NHẬT TIỀN THUÊ NHÀ 30 GIÂY ----------------
  function updateRentTimers(dt) {
    let earnedAny = false;
    APARTMENTS.forEach(apt => {
      const r = gameState.rooms[apt.id];
      if (!r || !r.unlocked || !r.occupied) return;

      r.rentTimer += dt;
      if (r.rentTimer >= RENT_CYCLE_SEC) {
        r.rentTimer -= RENT_CYCLE_SEC;
        const rent = getRoomRent(apt.id);
        gameState.coins += rent;
        earnedAny = true;

        const doorX = apt.side === 'left' ? apt.x + apt.w - 30 : apt.x + 30;
        spawnFloatingCoin(doorX, FLOOR_Y[apt.floor] - 72, rent);

        const tenant = residents.find(res => res.homeApt === apt.id);
        if (tenant && tenant.state !== 'sleeping') {
          triggerBubble(tenant, 'heart', 3.2);
        }
      }
    });

    if (earnedAny) {
      updateCoinsHud();
      saveGameState();
    }
  }

  // ---------------- HÀM HỖ TRỢ VẼ HÌNH KHỐI 2D ----------------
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

  function fillStrokeRect(x, y, w, h, r, fill, stroke = PALETTE.choco, lw = 1.8) {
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

  // ---------------- VẼ BỐI CẢNH & KIẾN TRÚC ----------------
  function drawSkyAndGround(time) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, WORLD.groundY);
    skyGrad.addColorStop(0, '#F5EFE3');
    skyGrad.addColorStop(1, '#FDF8F0');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-400, -300, WORLD.width + 800, WORLD.groundY + 300);

    clouds.forEach(c => {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.s, c.s);
      ctx.fillStyle = 'rgba(255, 253, 249, 0.92)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.arc(24, -6, 26, 0, Math.PI * 2);
      ctx.arc(52, 0, 20, 0, Math.PI * 2);
      ctx.arc(26, 8, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    ctx.fillStyle = '#E4ECD9';
    ctx.beginPath();
    ctx.moveTo(-300, WORLD.groundY);
    ctx.quadraticCurveTo(140, 495, 420, WORLD.groundY);
    ctx.quadraticCurveTo(900, 480, 1550, WORLD.groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.grassMain;
    ctx.fillRect(-400, WORLD.groundY, WORLD.width + 800, 34);
    ctx.fillStyle = PALETTE.soil;
    ctx.fillRect(-400, WORLD.groundY + 34, WORLD.width + 800, 260);

    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-400, WORLD.groundY);
    ctx.lineTo(WORLD.width + 400, WORLD.groundY);
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      fillStrokeRect(54 + i * 48, WORLD.groundY + 5, 34, 10, 5, '#F5EBDC', PALETTE.choco, 1.3);
    }

    drawGardenTree(68, WORLD.groundY, time, 1.0);
    drawGardenTree(1162, WORLD.groundY, time + 1.4, 0.85);

    for (let x = 22; x < 236; x += 22) {
      fillStrokeRect(x, WORLD.groundY - 28, 10, 28, 4, '#FFFDF9', PALETTE.choco, 1.4);
    }
    fillStrokeRect(18, WORLD.groundY - 21, 224, 5, 2, '#F5EBDC', PALETTE.choco, 1.3);

    drawGardenBench(96, WORLD.groundY);
    drawGardenLamp(218, WORLD.groundY);
    drawFlowerBush(192, WORLD.groundY, '#A8C69F', '#F4C2C2');
    drawFlowerBush(1122, WORLD.groundY, '#99BA8F', '#F7DCA8');
  }

  function drawGardenTree(x, groundY, time, scale) {
    const sway = Math.sin(time * 1.4) * 2.5;
    ctx.save();
    ctx.translate(x, groundY);
    ctx.scale(scale, scale);
    fillStrokeRect(-9, -76, 18, 76, 6, '#B99268', PALETTE.choco, 1.8);
    ctx.fillStyle = '#A8C69F';
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.8;
    [
      { cx: -22 + sway * 0.7, cy: -86, r: 24 },
      { cx: 22 + sway * 0.7, cy: -84, r: 23 },
      { cx: sway, cy: -108, r: 30 }
    ].forEach(p => {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.fillStyle = '#CBE0C4';
    ctx.beginPath();
    ctx.arc(-6 + sway, -114, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.peach;
    [[-16, -88], [16, -90], [6, -116]].forEach(([fx, fy]) => {
      ctx.beginPath();
      ctx.arc(fx + sway * 0.8, fy, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawGardenBench(x, groundY) {
    fillStrokeRect(x + 8, groundY - 14, 5, 14, 2, PALETTE.choco, PALETTE.choco, 1);
    fillStrokeRect(x + 59, groundY - 14, 5, 14, 2, PALETTE.choco, PALETTE.choco, 1);
    fillStrokeRect(x + 4, groundY - 32, 64, 11, 4, PALETTE.woodMid, PALETTE.choco, 1.6);
    fillStrokeRect(x, groundY - 18, 72, 7, 3, PALETTE.woodLight, PALETTE.choco, 1.6);
  }

  function drawGardenLamp(x, groundY) {
    fillStrokeRect(x - 3, groundY - 78, 6, 78, 3, '#7C6B61', PALETTE.choco, 1.5);
    fillStrokeRect(x - 10, groundY - 6, 20, 6, 3, '#7C6B61', PALETTE.choco, 1.4);
    ctx.fillStyle = PALETTE.warmGlow;
    ctx.beginPath();
    ctx.arc(x, groundY - 84, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF5D6';
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, groundY - 84, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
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

  function drawBuildingShell(time) {
    const bx = WORLD.buildingX;
    const bw = WORLD.buildingW;
    const topY = FLOOR_Y[2] - WORLD.floorH;
    const totalH = WORLD.floorH * 3;

    ctx.fillStyle = 'rgba(92, 75, 67, 0.14)';
    roundRect(bx - 12, WORLD.groundY - 4, bw + 24, 14, 7);
    ctx.fill();

    fillStrokeRect(bx + bw - 145, topY - 88, 32, 48, 5, '#E4C7B7', PALETTE.choco, 2);
    fillStrokeRect(bx + bw - 150, topY - 94, 42, 10, 4, '#F5EBDC', PALETTE.choco, 2);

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
    ctx.moveTo(bx - 28, topY + 2);
    ctx.lineTo(bx + 36, topY - 62);
    ctx.lineTo(bx + bw - 36, topY - 62);
    ctx.lineTo(bx + bw + 28, topY + 2);
    ctx.closePath();
    ctx.fillStyle = PALETTE.roofMain;
    ctx.fill();
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(92, 75, 67, 0.18)';
    ctx.lineWidth = 1.4;
    for (let x = bx + 44; x < bx + bw - 40; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, topY - 60);
      ctx.lineTo(x - 10, topY - 2);
      ctx.stroke();
    }

    fillStrokeRect(bx + bw / 2 - 96, topY - 46, 192, 32, 12, '#FFFDF9', PALETTE.choco, 2);
    ctx.fillStyle = PALETTE.choco;
    ctx.font = '700 13px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏡 COZY APARTMENT', bx + bw / 2, topY - 30);

    for (let i = 0; i < 15; i++) {
      const lx = bx + 16 + i * ((bw - 32) / 14);
      const ly = topY + 5 + Math.sin(i * 0.9) * 2;
      const glow = 0.75 + Math.sin(time * 2.5 + i) * 0.25;
      ctx.fillStyle = `rgba(255, 236, 179, ${glow})`;
      ctx.beginPath();
      ctx.arc(lx, ly, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    fillStrokeRect(bx, topY, bw, totalH, 6, PALETTE.cream, PALETTE.choco, 2.4);

    [1, 2].forEach(f => {
      const fy = FLOOR_Y[f];
      fillStrokeRect(bx - 42, fy - 7, 44, 9, 4, PALETTE.woodMid, PALETTE.choco, 1.8);
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx - 38, fy - 34);
      ctx.lineTo(bx, fy - 34);
      ctx.stroke();
      for (let rx = bx - 36; rx < bx; rx += 9) {
        ctx.beginPath();
        ctx.moveTo(rx, fy - 34);
        ctx.lineTo(rx, fy - 7);
        ctx.stroke();
      }
      fillStrokeRect(bx - 30, fy - 19, 16, 12, 3, '#DF9F89', PALETTE.choco, 1.4);
      ctx.fillStyle = PALETTE.sage;
      ctx.beginPath();
      ctx.arc(bx - 22, fy - 23, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  function drawWindow(x, y, w, h, curtainColor) {
    fillStrokeRect(x, y, w, h, 8, PALETTE.glass, PALETTE.choco, 1.7);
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

    ctx.fillStyle = curtainColor;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 18, y);
    ctx.quadraticCurveTo(x + 12, y + h * 0.55, x, y + h * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w - 18, y);
    ctx.quadraticCurveTo(x + w - 12, y + h * 0.55, x + w, y + h * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x, y + h / 2);
    ctx.lineTo(x + w, y + h / 2);
    ctx.stroke();
    fillStrokeRect(x - 4, y + h - 2, w + 8, 6, 3, '#FFFDF9', PALETTE.choco, 1.5);
  }

  function drawPottedPlant(x, floorY, height = 28) {
    ctx.fillStyle = '#E0A890';
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 9, floorY - 14);
    ctx.lineTo(x + 9, floorY - 14);
    ctx.lineTo(x + 7, floorY);
    ctx.lineTo(x - 7, floorY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.sage;
    [
      { dx: -6, dy: -height + 8, rx: 6, ry: 10, rot: -0.35 },
      { dx: 6, dy: -height + 8, rx: 6, ry: 10, rot: 0.35 },
      { dx: 0, dy: -height + 3, rx: 6, ry: 11, rot: 0 }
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

  // ---------------- VẼ NỘI THẤT THEO CẤP ĐỘ (LV 0 -> LV 3) ----------------
  function drawEmptySlot(slot, isHovered) {
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.fillStyle = isHovered ? 'rgba(168, 198, 159, 0.32)' : 'rgba(255, 253, 249, 0.55)';
    ctx.strokeStyle = isHovered ? PALETTE.sageDark : 'rgba(92, 75, 67, 0.32)';
    ctx.lineWidth = isHovered ? 2.2 : 1.5;
    roundRect(slot.x + 2, slot.y + 4, slot.w - 4, slot.h - 6, 10);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    const cx = slot.x + slot.w / 2;
    const cy = slot.y + slot.h / 2 + 1;
    ctx.fillStyle = isHovered ? PALETTE.sage : '#FFFDF9';
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.choco;
    ctx.font = '700 13px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', cx, cy + 0.5);
    ctx.restore();
  }

  function drawLevelStars(cx, y, level) {
    if (level <= 0) return;
    const totalW = level * 9;
    const startX = cx - totalW / 2 + 4.5;
    for (let i = 0; i < level; i++) {
      ctx.fillStyle = PALETTE.gold;
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(startX + i * 9, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawBed(x, floorY, blanketColor, facingRight, level = 1) {
    const w = 88;
    const headH = level >= 3 ? 46 : 40;
    const headX = facingRight ? x : x + w - 12;
    fillStrokeRect(headX, floorY - headH, 12, headH, 4, level >= 2 ? '#C69D71' : PALETTE.woodDark, PALETTE.choco, 1.6);
    fillStrokeRect(x + 4, floorY - 12, w - 8, 12, 3, PALETTE.woodMid, PALETTE.choco, 1.5);
    fillStrokeRect(x + 4, floorY - 24, w - 8, 14, 5, '#FFFDF9', PALETTE.choco, 1.6);

    const pillowX = facingRight ? x + 13 : x + w - 33;
    fillStrokeRect(pillowX, floorY - 31, 20, 10, 5, '#FFFDF9', PALETTE.choco, 1.5);
    if (level >= 2) {
      const p2X = facingRight ? x + 22 : x + w - 38;
      fillStrokeRect(p2X, floorY - 35, 14, 8, 4, PALETTE.peachLight, PALETTE.choco, 1.3);
    }

    const quiltX = facingRight ? x + 31 : x + 4;
    fillStrokeRect(quiltX, floorY - 25, 53, 16, 6, blanketColor, PALETTE.choco, 1.6);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    const foldX = facingRight ? quiltX + 6 : quiltX + 47;
    ctx.beginPath();
    ctx.moveTo(foldX, floorY - 23);
    ctx.lineTo(foldX, floorY - 11);
    ctx.stroke();

    if (level >= 3) {
      const lampX = facingRight ? x + 6 : x + w - 6;
      ctx.fillStyle = PALETTE.warmGlow;
      ctx.beginPath();
      ctx.arc(lampX, floorY - headH - 4, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.goldLight;
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(lampX, floorY - headH - 4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawDesk(x, floorY, level = 1) {
    const w = 64;
    fillStrokeRect(x + 21, floorY - 20, 22, 5, 2, level >= 2 ? PALETTE.peach : PALETTE.peachLight, PALETTE.choco, 1.4);
    fillStrokeRect(x + 24, floorY - 15, 4, 15, 2, PALETTE.woodDark, PALETTE.choco, 1.3);
    fillStrokeRect(x + 36, floorY - 15, 4, 15, 2, PALETTE.woodDark, PALETTE.choco, 1.3);
    fillStrokeRect(x + 4, floorY - 30, 5, 30, 2, PALETTE.woodDark, PALETTE.choco, 1.5);
    fillStrokeRect(x + w - 20, floorY - 30, 16, 30, 3, PALETTE.woodMid, PALETTE.choco, 1.5);
    fillStrokeRect(x, floorY - 34, w, 7, 3, PALETTE.woodLight, PALETTE.choco, 1.6);

    if (level === 1) {
      fillStrokeRect(x + 12, floorY - 40, 18, 6, 2, PALETTE.sageLight, PALETTE.choco, 1.3);
      fillStrokeRect(x + 15, floorY - 45, 14, 5, 2, PALETTE.peachLight, PALETTE.choco, 1.2);
    } else {
      fillStrokeRect(x + 12, floorY - 46, level >= 3 ? 28 : 22, 12, 3, '#FFFDF9', PALETTE.choco, 1.4);
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 50, floorY - 34);
      ctx.lineTo(x + 54, floorY - 46);
      ctx.lineTo(x + 46, floorY - 49);
      ctx.stroke();
      ctx.fillStyle = level >= 3 ? PALETTE.goldLight : PALETTE.sage;
      ctx.beginPath();
      ctx.arc(x + 45, floorY - 48, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (level >= 3) {
      ctx.fillStyle = PALETTE.warmGlow;
      ctx.beginPath();
      ctx.arc(x + 45, floorY - 44, 13, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSofa(x, floorY, color, level = 1) {
    const w = 76;
    fillStrokeRect(x + 6, floorY - 34, w - 12, 22, 8, color, PALETTE.choco, 1.6);
    fillStrokeRect(x, floorY - 24, 12, 20, 5, color, PALETTE.choco, 1.6);
    fillStrokeRect(x + w - 12, floorY - 24, 12, 20, 5, color, PALETTE.choco, 1.6);
    fillStrokeRect(x + 9, floorY - 18, w - 18, 12, 5, color, PALETTE.choco, 1.6);
    if (level >= 2) {
      fillStrokeRect(x + 14, floorY - 28, 14, 11, 4, '#FFFDF9', PALETTE.choco, 1.3);
    }
    if (level >= 3) {
      fillStrokeRect(x + w - 28, floorY - 28, 14, 11, 4, PALETTE.goldLight, PALETTE.choco, 1.3);
      fillStrokeRect(x + 22, floorY - 8, 32, 5, 2, PALETTE.woodLight, PALETTE.choco, 1.3);
    }
    fillStrokeRect(x + 8, floorY - 5, 5, 5, 1, PALETTE.woodDark, PALETTE.choco, 1.2);
    fillStrokeRect(x + w - 13, floorY - 5, 5, 5, 1, PALETTE.woodDark, PALETTE.choco, 1.2);
  }

  function drawFridge(x, floorY, color, level = 1) {
    const w = 38;
    const h = level >= 2 ? 68 : 54;
    fillStrokeRect(x, floorY - h, w, h, 8, color, PALETTE.choco, 1.7);
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.5;
    if (level >= 2) {
      ctx.beginPath();
      ctx.moveTo(x + 2, floorY - 44);
      ctx.lineTo(x + w - 2, floorY - 44);
      ctx.stroke();
      fillStrokeRect(x + 6, floorY - 58, 4, 10, 2, '#D7C4B4', PALETTE.choco, 1.2);
    }
    fillStrokeRect(x + 6, floorY - 36, 4, 14, 2, '#D7C4B4', PALETTE.choco, 1.2);
    if (level >= 3) {
      fillStrokeRect(x + 12, floorY - h - 9, 14, 9, 3, '#E0A890', PALETTE.choco, 1.3);
      ctx.fillStyle = PALETTE.sage;
      ctx.beginPath();
      ctx.arc(x + 19, floorY - h - 12, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.peach;
      ctx.beginPath();
      ctx.arc(x + 26, floorY - 54, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHangingLamp(x, ceilingY) {
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, ceilingY);
    ctx.lineTo(x, ceilingY + 18);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 238, 195, 0.35)';
    ctx.beginPath();
    ctx.moveTo(x - 8, ceilingY + 24);
    ctx.lineTo(x + 8, ceilingY + 24);
    ctx.lineTo(x + 34, ceilingY + 72);
    ctx.lineTo(x - 34, ceilingY + 72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F7E7C6';
    ctx.beginPath();
    ctx.arc(x, ceilingY + 24, 11, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawApartments() {
    APARTMENTS.forEach(apt => {
      const r = gameState.rooms[apt.id];
      const fy = FLOOR_Y[apt.floor];
      const topY = apt.y;

      ctx.fillStyle = apt.wallColor;
      ctx.fillRect(apt.x + 2, topY + 2, apt.w - 4, apt.h - 4);
      ctx.fillStyle = apt.wainscot;
      ctx.fillRect(apt.x + 2, fy - 48, apt.w - 4, 46);
      fillStrokeRect(apt.x, fy - 8, apt.w, 8, 0, PALETTE.woodLight, PALETTE.choco, 1.5);

      if (!r.unlocked) {
        ctx.fillStyle = 'rgba(245, 235, 220, 0.86)';
        ctx.fillRect(apt.x + 2, topY + 2, apt.w - 4, apt.h - 10);

        const isHover = hoveredTarget?.type === 'unlock' && hoveredTarget.aptId === apt.id;
        const cardW = 196;
        const cardH = 56;
        const cx = apt.x + (apt.w - cardW) / 2;
        const cy = topY + (apt.h - cardH) / 2 - 4;
        fillStrokeRect(cx, cy, cardW, cardH, 14, isHover ? '#FFFDF9' : '#FDF8F0', isHover ? PALETTE.sageDark : PALETTE.choco, isHover ? 2.2 : 1.7);

        ctx.fillStyle = PALETTE.choco;
        ctx.font = '700 13px Quicksand, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🔒 Mở khóa Phòng ${apt.label}`, cx + cardW / 2, cy + 20);

        ctx.fillStyle = PALETTE.chocoSoft;
        ctx.font = '700 11.5px Quicksand, sans-serif';
        ctx.fillText(`🪙 ${apt.unlockCost} xu`, cx + cardW / 2, cy + 39);
        return;
      }

      if (r.furniture.sofa > 0) {
        ctx.fillStyle = apt.rugColor;
        roundRect(apt.layout.sofaX - 10, fy - 7, 96, 6, 3);
        ctx.fill();
      }

      drawWindow(apt.layout.windowX, topY + 28, 72, 52, apt.accent);

      const artX = apt.side === 'left' ? apt.x + 36 : apt.x + apt.w - 72;
      fillStrokeRect(artX, topY + 34, 34, 26, 4, '#FFFDF9', PALETTE.choco, 1.4);
      ctx.fillStyle = apt.accent;
      ctx.beginPath();
      ctx.arc(artX + 17, topY + 47, 7, 0, Math.PI * 2);
      ctx.fill();

      drawHangingLamp(apt.x + apt.w / 2, topY + 2);
      drawRoomHeaderBar(apt, r);

      apt.slots.forEach(slot => {
        const lv = r.furniture[slot.key] || 0;
        const isHover = hoveredTarget?.type === 'slot' && hoveredTarget.aptId === apt.id && hoveredTarget.slotKey === slot.key;

        if (lv === 0) {
          drawEmptySlot(slot, isHover);
        } else {
          if (isHover && lv < MAX_FURNITURE_LEVEL) {
            ctx.save();
            ctx.fillStyle = 'rgba(168, 198, 159, 0.24)';
            roundRect(slot.x - 4, slot.y - 4, slot.w + 8, slot.h + 8, 10);
            ctx.fill();
            ctx.restore();
          }

          if (slot.key === 'bed') drawBed(apt.layout.bedX, fy - 8, apt.bedBlanket, apt.side === 'left', lv);
          else if (slot.key === 'desk') drawDesk(apt.layout.deskX, fy - 8, lv);
          else if (slot.key === 'sofa') drawSofa(apt.layout.sofaX, fy - 8, apt.sofaColor, lv);
          else if (slot.key === 'fridge') drawFridge(apt.layout.fridgeX, fy - 8, apt.fridgeColor, lv);

          drawLevelStars(slot.x + slot.w / 2, slot.y - 6, lv);
        }
      });

      const plantX = apt.side === 'left' ? apt.layout.bedX + 98 : apt.layout.fridgeX + 48;
      drawPottedPlant(plantX, fy - 8, 25);

      if (!r.occupied) {
        const btnW = 132;
        const btnH = 26;
        const bx = apt.side === 'left' ? apt.x + apt.w - btnW - 12 : apt.x + 12;
        const by = topY + 34;
        const isHover = hoveredTarget?.type === 'invite' && hoveredTarget.aptId === apt.id;
        fillStrokeRect(bx, by, btnW, btnH, 13, isHover ? PALETTE.peach : '#FCEAEA', PALETTE.choco, 1.4);
        ctx.fillStyle = PALETTE.choco;
        ctx.font = '700 10.5px Quicksand, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`👋 Mời thuê · ${apt.inviteCost} xu`, bx + btnW / 2, by + btnH / 2 + 0.5);
      }
    });
  }

  function drawRoomHeaderBar(apt, r) {
    const topY = apt.y + 8;
    const comfort = getRoomComfort(apt.id);
    const sat = getRoomSatisfaction(apt.id);
    const rent = getRoomRent(apt.id);

    const pillX = apt.side === 'left' ? apt.x + 10 : apt.x + apt.w - 46;
    fillStrokeRect(pillX, topY, 36, 18, 9, '#FFFDF9', PALETTE.choco, 1.3);
    ctx.fillStyle = PALETTE.choco;
    ctx.font = '700 10px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(apt.label, pillX + 18, topY + 9.5);

    const statX = apt.side === 'left' ? apt.x + 52 : apt.x + 10;
    const statText = r.occupied ? `✨${comfort}  ♥${sat}%  🪙${rent}` : `✨${comfort} · Trống`;
    fillStrokeRect(statX, topY, r.occupied ? 124 : 84, 18, 9, 'rgba(255, 253, 249, 0.9)', 'rgba(92, 75, 67, 0.22)', 1.1);
    ctx.fillStyle = PALETTE.choco;
    ctx.font = '700 9.5px Quicksand, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(statText, statX + 8, topY + 9.5);

    if (r.occupied) {
      const barW = 54;
      const barH = 7;
      const barX = apt.side === 'left' ? apt.x + apt.w - barW - 10 : apt.x + apt.w - 110;
      const barY = topY + 6;
      const ratio = Math.min(1, r.rentTimer / RENT_CYCLE_SEC);

      fillStrokeRect(barX, barY, barW, barH, 4, '#EFE6D8', 'rgba(92, 75, 67, 0.28)', 1);
      if (ratio > 0.02) {
        fillStrokeRect(barX + 1, barY + 1, Math.max(4, (barW - 2) * ratio), barH - 2, 3, PALETTE.sage, null, 0);
      }
    }
  }

  function drawGroundFloor() {
    const fy = FLOOR_Y[0];
    const topY = fy - WORLD.floorH;
    const leftX = WORLD.buildingX;
    const leftW = WORLD.stairX - leftX;
    const rightX = WORLD.stairX + WORLD.stairW;
    const rightW = WORLD.buildingX + WORLD.buildingW - rightX;

    ctx.fillStyle = '#FDF7EC';
    ctx.fillRect(leftX + 2, topY + 2, leftW - 4, WORLD.floorH - 4);
    ctx.fillStyle = '#EFE3CF';
    ctx.fillRect(leftX + 2, fy - 46, leftW - 4, 44);
    fillStrokeRect(leftX, fy - 8, leftW, 8, 0, PALETTE.woodMid, PALETTE.choco, 1.5);
    fillStrokeRect(leftX - 2, fy - 88, 12, 80, 3, PALETTE.glass, PALETTE.choco, 1.8);
    drawWindow(leftX + 44, topY + 28, 76, 54, PALETTE.sageLight);

    fillStrokeRect(leftX + 188, topY + 26, 114, 34, 8, '#FFFDF9', PALETTE.choco, 1.6);
    ctx.fillStyle = PALETTE.choco;
    ctx.font = '700 11px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✨ QUẦY LỄ TÂN', leftX + 245, topY + 43);

    drawSofa(leftX + 48, fy - 8, PALETTE.peach, 2);
    drawPottedPlant(leftX + 142, fy - 8, 30);

    const deskX = leftX + 180;
    fillStrokeRect(deskX, fy - 42, 132, 34, 7, PALETTE.woodMid, PALETTE.choco, 1.8);
    fillStrokeRect(deskX - 4, fy - 46, 140, 8, 4, '#FFFDF9', PALETTE.choco, 1.6);
    ctx.strokeStyle = 'rgba(92, 75, 67, 0.18)';
    ctx.lineWidth = 1.4;
    for (let sx = deskX + 14; sx < deskX + 124; sx += 14) {
      ctx.beginPath();
      ctx.moveTo(sx, fy - 37);
      ctx.lineTo(sx, fy - 10);
      ctx.stroke();
    }
    fillStrokeRect(deskX + 22, fy - 62, 26, 16, 4, '#FFFDF9', PALETTE.choco, 1.5);
    ctx.fillStyle = '#F2CF7E';
    ctx.strokeStyle = PALETTE.choco;
    ctx.beginPath();
    ctx.arc(deskX + 94, fy - 46, 6, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawHangingLamp(leftX + 245, topY + 2);

    ctx.fillStyle = '#FAF8F1';
    ctx.fillRect(rightX + 2, topY + 2, rightW - 4, WORLD.floorH - 4);
    ctx.fillStyle = '#E1EBD9';
    ctx.fillRect(rightX + 2, fy - 46, rightW - 4, 44);
    fillStrokeRect(rightX, fy - 8, rightW, 8, 0, PALETTE.woodMid, PALETTE.choco, 1.5);
    drawWindow(rightX + 146, topY + 26, 78, 54, PALETTE.peachLight);

    const shelfX = rightX + 28;
    fillStrokeRect(shelfX, fy - 84, 68, 76, 6, PALETTE.woodMid, PALETTE.choco, 1.7);
    const bookColors = ['#F4C2C2', '#A8C69F', '#E9CFA3', '#BFD5D2', '#FFFDF9'];
    for (let row = 0; row < 3; row++) {
      const sy = fy - 62 + row * 22;
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(shelfX + 3, sy);
      ctx.lineTo(shelfX + 65, sy);
      ctx.stroke();
      for (let b = 0; b < 6; b++) {
        fillStrokeRect(shelfX + 7 + b * 9, sy - 15 + (b % 2) * 2, 7, 15 - (b % 2) * 2, 2, bookColors[(row * 3 + b) % bookColors.length], PALETTE.choco, 1);
      }
    }
    drawSofa(rightX + 138, fy - 8, PALETTE.sageLight, 2);
    drawPottedPlant(rightX + 236, fy - 8, 32);
    drawFridge(rightX + 296, fy - 8, '#F6EFE4', 2);
    drawHangingLamp(rightX + 185, topY + 2);
  }

  function drawStairwell() {
    const sx = WORLD.stairX;
    const sw = WORLD.stairW;
    const topY = FLOOR_Y[2] - WORLD.floorH;
    const totalH = WORLD.floorH * 3;
    ctx.fillStyle = '#F3EAD9';
    ctx.fillRect(sx, topY + 2, sw, totalH - 4);

    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 2;
    [sx, sx + sw].forEach(wallX => {
      for (let f = 0; f < 3; f++) {
        const ceilingY = FLOOR_Y[f] - WORLD.floorH;
        const doorTop = FLOOR_Y[f] - 66;
        ctx.beginPath();
        ctx.moveTo(wallX, ceilingY);
        ctx.lineTo(wallX, doorTop);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.woodDark;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(wallX, doorTop);
        ctx.lineTo(wallX, FLOOR_Y[f] - 8);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.choco;
        ctx.lineWidth = 2;
      }
    });

    FLOOR_Y.forEach(fy => fillStrokeRect(sx, fy - 8, sw, 8, 0, PALETTE.woodDark, PALETTE.choco, 1.5));
    drawStairFlight(STAIRS.f0BottomX, FLOOR_Y[0] - 8, STAIRS.f1LandingX, FLOOR_Y[1] - 8);
    drawStairFlight(STAIRS.f1LandingX, FLOOR_Y[1] - 8, STAIRS.f2TopX, FLOOR_Y[2] - 8);
  }

  function drawStairFlight(x1, y1, x2, y2) {
    const steps = 9;
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 3);
    ctx.lineTo(x2, y2 + 3);
    ctx.stroke();

    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      fillStrokeRect(x1 + (x2 - x1) * t - 7, y1 + (y2 - y1) * t - 3, 14, 5, 2, PALETTE.woodLight, PALETTE.choco, 1.2);
    }

    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 22);
    ctx.lineTo(x2, y2 - 22);
    ctx.stroke();

    [0.2, 0.5, 0.8].forEach(t => {
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - 22);
      ctx.stroke();
    });
  }

  function drawFloorDividers() {
    [FLOOR_Y[1], FLOOR_Y[2]].forEach(fy => {
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(WORLD.buildingX, fy);
      ctx.lineTo(WORLD.buildingX + WORLD.buildingW, fy);
      ctx.stroke();
    });
  }

  // ---------------- VẼ NHÂN VẬT CHIBI ----------------
  function drawResident(res, time) {
    const baseY = res.y - 8;
    ctx.save();

    if (res.state === 'sleeping') {
      ctx.translate(res.x, baseY - 20);
      ctx.save();
      ctx.rotate(res.facing === 1 ? Math.PI / 2 : -Math.PI / 2);
      fillStrokeRect(-7, -14, 14, 18, 6, res.outfit, PALETTE.choco, 1.6);
      ctx.restore();
      const headOffsetX = res.facing === 1 ? -14 : 14;
      drawChibiHead(headOffsetX, -2, res, true);
      const zFloat = (time * 16) % 24;
      ctx.fillStyle = PALETTE.chocoSoft;
      ctx.font = '700 11px Quicksand, sans-serif';
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.max(0.15, 1 - zFloat / 24);
      ctx.fillText('z', headOffsetX + 12, -16 - zFloat * 0.7);
      ctx.font = '700 9px Quicksand, sans-serif';
      ctx.fillText('z', headOffsetX + 20, -24 - zFloat);
      ctx.restore();
      return;
    }

    const isSitting = res.state === 'sitting';
    const isWalking = res.state === 'walking';
    const bob = isWalking ? Math.abs(Math.sin(res.walkPhase)) * 2.5 : Math.sin(res.idlePhase) * 0.9;
    ctx.translate(res.x, baseY + (isSitting ? -10 : 0));

    if (!isSitting) {
      ctx.fillStyle = 'rgba(92, 75, 67, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const legSwing = isWalking ? Math.sin(res.walkPhase) * 5 : 0;
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    if (isSitting) {
      ctx.beginPath();
      ctx.moveTo(-4, -8);
      ctx.lineTo(-4 + res.facing * 6, -2);
      ctx.moveTo(4, -8);
      ctx.lineTo(4 + res.facing * 6, -2);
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
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-7, -23 - bob);
    ctx.lineTo(7, -23 - bob);
    ctx.quadraticCurveTo(10, -10 - bob, 8, -9 - bob);
    ctx.lineTo(-8, -9 - bob);
    ctx.quadraticCurveTo(-10, -10 - bob, -7, -23 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const isStretching = res.state === 'idle' && Math.sin(res.idlePhase * 0.7) > 0.45;
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 2.6;
    if (isStretching) {
      const stretchLift = 6 + Math.sin(res.idlePhase * 2) * 2;
      ctx.beginPath();
      ctx.moveTo(-7, -20 - bob);
      ctx.lineTo(-13, -24 - stretchLift);
      ctx.moveTo(7, -20 - bob);
      ctx.lineTo(13, -24 - stretchLift);
      ctx.stroke();
    } else {
      const armSwing = isWalking ? Math.sin(res.walkPhase) * 4 : 0;
      ctx.beginPath();
      ctx.moveTo(-7, -20 - bob);
      ctx.lineTo(-10, -13 - bob + armSwing);
      ctx.moveTo(7, -20 - bob);
      ctx.lineTo(10, -13 - bob - armSwing);
      ctx.stroke();
    }

    drawChibiHead(0, -33 - bob, res, false);
    if (res.bubble) drawEmotionBubble(0, -56 - bob, res.bubble);
    ctx.restore();
  }

  function drawChibiHead(cx, cy, res, isSleeping) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = res.hairColor;
    ctx.strokeStyle = PALETTE.choco;
    ctx.lineWidth = 1.6;

    if (res.hairStyle === 'long') {
      roundRect(-13, -4, 26, 18, 8);
      ctx.fill();
      ctx.stroke();
    } else if (res.hairStyle === 'buns') {
      ctx.beginPath();
      ctx.arc(-11, -9, 5.5, 0, Math.PI * 2);
      ctx.arc(11, -9, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#FFEFE2';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = res.hairColor;
    ctx.beginPath();
    ctx.arc(0, -2.5, 12.2, Math.PI * 1.04, Math.PI * -0.04);
    if (res.hairStyle === 'curly') {
      ctx.arc(6, -4, 4.5, 0, Math.PI);
      ctx.arc(0, -4, 4.5, 0, Math.PI);
      ctx.arc(-6, -4, 4.5, 0, Math.PI);
    } else {
      ctx.quadraticCurveTo(0, -1, -12, -3.5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (res.accessory === 'bow') {
      ctx.fillStyle = PALETTE.peach;
      ctx.beginPath();
      ctx.arc(7, -10, 3.6, 0, Math.PI * 2);
      ctx.arc(11, -8, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (res.accessory === 'headband') {
      ctx.strokeStyle = '#FFFDF9';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -2, 11.4, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
    } else if (res.accessory === 'beret') {
      ctx.fillStyle = PALETTE.peach;
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(-2, -11, 11, 5, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const lookX = isSleeping ? 0 : res.facing * 2.2;
    ctx.fillStyle = 'rgba(244, 152, 152, 0.58)';
    ctx.beginPath();
    ctx.ellipse(-5.5 + lookX, 3.4, 2.7, 1.7, 0, 0, Math.PI * 2);
    ctx.ellipse(5.5 + lookX, 3.4, 2.7, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.choco;
    ctx.fillStyle = PALETTE.choco;
    ctx.lineWidth = 1.4;
    if (isSleeping || res.isBlinking) {
      ctx.beginPath();
      ctx.arc(-4 + lookX, 1, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(4 + lookX, 1, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-4 + lookX, 1, 1.65, 0, Math.PI * 2);
      ctx.arc(4 + lookX, 1, 1.65, 0, Math.PI * 2);
      ctx.fill();
    }

    if (res.accessory === 'glasses') {
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(-4 + lookX, 1, 3.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(4 + lookX, 1, 3.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.8 + lookX, 1);
      ctx.lineTo(0.8 + lookX, 1);
      ctx.stroke();
    }

    if (!isSleeping) {
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(lookX, 3.3, 1.9, 0.15 * Math.PI, 0.85 * Math.PI);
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
    fillStrokeRect(-13, -13, 26, 22, 10, '#FFFDF9', PALETTE.choco, 1.4);
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.moveTo(-3, 8);
    ctx.lineTo(3, 8);
    ctx.lineTo(0, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (bubble.type === 'heart') {
      ctx.fillStyle = '#EB9898';
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.bezierCurveTo(-6, -2, -6, -7, -2.5, -7);
      ctx.bezierCurveTo(-0.8, -7, 0, -5.5, 0, -4.5);
      ctx.bezierCurveTo(0, -5.5, 0.8, -7, 2.5, -7);
      ctx.bezierCurveTo(6, -7, 6, -2, 0, 3);
      ctx.fill();
    } else if (bubble.type === 'music') {
      ctx.fillStyle = '#7FA876';
      ctx.strokeStyle = '#7FA876';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-2.5, 1.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-0.5, 1.5);
      ctx.lineTo(-0.5, -6.5);
      ctx.lineTo(4.5, -4.5);
      ctx.stroke();
    } else if (bubble.type === 'coffee') {
      fillStrokeRect(-4.5, -4, 8, 7, 2, '#D4B58D', PALETTE.choco, 1.1);
      ctx.strokeStyle = PALETTE.choco;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(4, -0.5, 2, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------------- VẼ HIỆU ỨNG LẤP LÁNH, XU BAY & TOOLTIP ----------------
  function drawSparklesAndCoins() {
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
        ctx.arc(0, 0, s.size * 0.55, 0, Math.PI * 2);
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
      fillStrokeRect(c.x - 28, fy - 12, 56, 22, 11, '#FFF6DA', PALETTE.choco, 1.3);
      ctx.fillStyle = PALETTE.choco;
      ctx.font = '700 11px Quicksand, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`🪙 +${c.amount}`, c.x, fy - 0.5);
      ctx.restore();
    });

    if (hoveredTarget && hoveredTarget.type === 'slot') {
      const { label, x, y } = hoveredTarget;
      ctx.save();
      ctx.font = '700 11px Quicksand, sans-serif';
      const w = ctx.measureText(label).width + 20;
      fillStrokeRect(x - w / 2, y - 28, w, 22, 11, 'rgba(255, 253, 249, 0.96)', PALETTE.choco, 1.3);
      ctx.fillStyle = PALETTE.choco;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y - 17);
      ctx.restore();
    }
  }

  function drawCameraControls() {
    uiButtons.length = 0;
    const btnSize = 28;
    const gap = 6;
    const totalW = btnSize * 3 + 46 + gap * 3 + 16;
    const x0 = viewW - totalW - 14;
    const y0 = viewH - btnSize - 14;

    fillStrokeRect(x0, y0 - 4, totalW, btnSize + 8, 16, 'rgba(255, 253, 249, 0.88)', 'rgba(92, 75, 67, 0.2)', 1.4);

    const items = [
      { id: 'zoomOut', label: '−', w: btnSize },
      { id: 'zoomLabel', label: `${Math.round(camera.zoom * 100)}%`, w: 46, isLabel: true },
      { id: 'zoomIn', label: '+', w: btnSize },
      { id: 'reset', label: '⟲', w: btnSize }
    ];

    let curX = x0 + 8;
    items.forEach(item => {
      if (!item.isLabel) {
        fillStrokeRect(curX, y0, item.w, btnSize, 10, '#F6EFE4', 'rgba(92, 75, 67, 0.18)', 1.2);
        uiButtons.push({ id: item.id, x: curX, y: y0, w: item.w, h: btnSize });
      }
      ctx.fillStyle = PALETTE.choco;
      ctx.font = item.isLabel ? '700 11px Quicksand, sans-serif' : '700 14px Quicksand, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.label, curX + item.w / 2, y0 + btnSize / 2 + 0.5);
      curX += item.w + gap;
    });
  }

  // ---------------- DÒ VỊ TRÍ CLICK TRÊN TÒA NHÀ ----------------
  function hitTestWorld(wx, wy) {
    for (const apt of APARTMENTS) {
      if (wx < apt.x || wx > apt.x + apt.w || wy < apt.y || wy > apt.y + apt.h) continue;
      const r = gameState.rooms[apt.id];

      if (!r.unlocked) {
        return { type: 'unlock', aptId: apt.id, apt };
      }

      if (!r.occupied) {
        const btnW = 132;
        const btnH = 26;
        const bx = apt.side === 'left' ? apt.x + apt.w - btnW - 12 : apt.x + 12;
        const by = apt.y + 34;
        if (wx >= bx && wx <= bx + btnW && wy >= by && wy <= by + btnH) {
          return { type: 'invite', aptId: apt.id, apt };
        }
      }

      for (const slot of apt.slots) {
        if (wx >= slot.x - 4 && wx <= slot.x + slot.w + 4 && wy >= slot.y - 6 && wy <= slot.y + slot.h + 4) {
          const lv = r.furniture[slot.key] || 0;
          const meta = FURNITURE_META[slot.key];
          const label =
            lv === 0
              ? `${meta.icon} Lắp ${meta.name} (Học từ)`
              : lv < MAX_FURNITURE_LEVEL
                ? `${meta.icon} Nâng ${meta.name} Lv.${lv} → Lv.${lv + 1}`
                : `${meta.icon} ${meta.name} (Tối đa Lv.3)`;
          return {
            type: 'slot',
            aptId: apt.id,
            apt,
            slotKey: slot.key,
            slot,
            level: lv,
            label,
            x: slot.x + slot.w / 2,
            y: slot.y
          };
        }
      }
    }
    return null;
  }

  // ---------------- MODAL THỬ THÁCH TỪ VỰNG MUA/NÂNG CẤP NỘI THẤT ----------------
  const quizEls = {
    modal: document.getElementById('modalGameQuiz'),
    badge: document.getElementById('quizTargetBadge'),
    title: document.getElementById('quizTargetTitle'),
    promptBox: document.getElementById('quizPromptBox'),
    interaction: document.getElementById('quizInteractionArea'),
    btnSpeak: document.getElementById('btnQuizSpeak'),
    btnClose: document.getElementById('btnCloseGameQuiz'),
    modeBtns: document.querySelectorAll('[data-quiz-mode]')
  };

  const quizState = {
    open: false,
    mode: 'mc',
    step: 'answer',
    target: null,
    word: null,
    isDue: true,
    options: [],
    wrongIndices: new Set(),
    typeError: ''
  };

  function escapeHtml(str = '') {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showMiniToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(showMiniToast._t);
    showMiniToast._t = setTimeout(() => toast.classList.add('hidden'), 2400);
  }

  function openFurnitureQuiz(hit) {
    if (hit.level >= MAX_FURNITURE_LEVEL) {
      showMiniToast(`${FURNITURE_META[hit.slotKey].name} đã đạt cấp tối đa (Lv.3) ✨`);
      return;
    }

    const challenge = window.SRSApp?.getChallengeWord?.();
    if (!challenge || !challenge.word) {
      showMiniToast('Kho từ đang trống — hãy thêm từ mới trước nhé!');
      return;
    }

    quizState.open = true;
    quizState.step = 'answer';
    quizState.target = {
      aptId: hit.aptId,
      slotKey: hit.slotKey,
      slot: hit.slot,
      nextLevel: hit.level + 1
    };
    quizState.word = challenge.word;
    quizState.isDue = challenge.isDue;
    quizState.wrongIndices = new Set();
    quizState.typeError = '';

    const distractors = window.SRSApp.getDistractors(challenge.word.id, 3);
    quizState.options = [
      { text: challenge.word.meaning, isCorrect: true },
      ...distractors.map(d => ({ text: d, isCorrect: false }))
    ].sort(() => Math.random() - 0.5);

    const meta = FURNITURE_META[hit.slotKey];
    quizEls.badge.textContent = `Phòng ${hit.aptId} · ${challenge.isDue ? 'Từ đến hạn ôn' : 'Ôn luyện thêm'}`;
    quizEls.title.textContent =
      hit.level === 0
        ? `${meta.icon} Lắp đặt ${meta.name} (Lv.1)`
        : `${meta.icon} Nâng cấp ${meta.name} lên Lv.${hit.level + 1}`;

    quizEls.modal.classList.remove('hidden');
    renderQuizModal();
    window.SRSApp?.speak?.(quizState.word.word);
  }

  function closeFurnitureQuiz() {
    quizState.open = false;
    quizEls.modal.classList.add('hidden');
  }

  function renderQuizModal() {
    if (!quizState.open || !quizState.word) return;
    const w = quizState.word;

    quizEls.modeBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.quizMode === quizState.mode);
    });

    if (quizState.step === 'rate') {
      const previews = window.SRSApp.previewRatings(w.id);
      quizEls.promptBox.innerHTML = `
        <div class="quiz-main-prompt">${escapeHtml(w.word)}</div>
        ${w.phonetic ? `<div class="quiz-sub-prompt">${escapeHtml(w.phonetic)}</div>` : ''}
        <div class="quiz-sub-prompt" style="color:#5C4B43; margin-top:6px;">${escapeHtml(w.meaning)}</div>
        ${w.example ? `<div class="quiz-example-box">“${escapeHtml(w.example)}”</div>` : ''}
      `;

      quizEls.interaction.innerHTML = `
        <div class="quiz-srs-label">✨ Chính xác! Chọn mức độ nhớ (1–4) để lắp đặt ngay:</div>
        <div class="rating-grid">
          <button class="rate-btn rate-1" data-quiz-rate="1" type="button">
            <span class="rate-title">[1] Quên</span>
            <span class="rate-time">${previews[1]}</span>
          </button>
          <button class="rate-btn rate-2" data-quiz-rate="2" type="button">
            <span class="rate-title">[2] Khó</span>
            <span class="rate-time">${previews[2]}</span>
          </button>
          <button class="rate-btn rate-3" data-quiz-rate="3" type="button">
            <span class="rate-title">[3] Tốt</span>
            <span class="rate-time">${previews[3]}</span>
          </button>
          <button class="rate-btn rate-4" data-quiz-rate="4" type="button">
            <span class="rate-title">[4] Dễ</span>
            <span class="rate-time">${previews[4]}</span>
          </button>
        </div>
      `;

      quizEls.interaction.querySelectorAll('[data-quiz-rate]').forEach(btn => {
        btn.addEventListener('click', () => finishQuizWithSRS(Number(btn.dataset.quizRate)));
      });
      return;
    }

    if (quizState.mode === 'mc') {
      quizEls.promptBox.innerHTML = `
        <div class="quiz-main-prompt">${escapeHtml(w.word)}</div>
        ${w.phonetic ? `<div class="quiz-sub-prompt">${escapeHtml(w.phonetic)}</div>` : ''}
      `;

      quizEls.interaction.innerHTML = `
        <div class="quiz-mc-grid">
          ${quizState.options
            .map((opt, idx) => {
              const wrongCls = quizState.wrongIndices.has(idx) ? 'is-wrong' : '';
              return `
                <button class="quiz-option ${wrongCls}" data-mc-index="${idx}" type="button">
                  <span class="quiz-option-key">${idx + 1}</span>
                  <span>${escapeHtml(opt.text)}</span>
                </button>
              `;
            })
            .join('')}
        </div>
        <div class="quiz-feedback ${quizState.wrongIndices.size ? 'err' : ''}">
          ${quizState.wrongIndices.size ? 'Chưa đúng rồi, thử chọn lại nhé!' : ''}
        </div>
      `;

      quizEls.interaction.querySelectorAll('[data-mc-index]').forEach(btn => {
        btn.addEventListener('click', () => handleMcChoice(Number(btn.dataset.mcIndex)));
      });
      return;
    }

    const firstHint = w.word[0] + '·'.repeat(Math.max(1, w.word.length - 1));
    quizEls.promptBox.innerHTML = `
      <div class="quiz-main-prompt">${escapeHtml(w.meaning)}</div>
      <div class="quiz-sub-prompt">Gợi ý: ${escapeHtml(firstHint)} ${w.phonetic ? `(${escapeHtml(w.phonetic)})` : ''}</div>
    `;

    quizEls.interaction.innerHTML = `
      <form class="quiz-type-form" id="quizTypeForm">
        <input type="text" id="quizTypeInput" class="input-field" autocomplete="off" spellcheck="false" placeholder="Gõ từ tiếng Anh rồi nhấn Enter..." />
        <button class="btn btn-sage" type="submit">Kiểm tra</button>
      </form>
      <div class="quiz-feedback err">${escapeHtml(quizState.typeError)}</div>
    `;

    const input = document.getElementById('quizTypeInput');
    input?.focus();
    document.getElementById('quizTypeForm')?.addEventListener('submit', e => {
      e.preventDefault();
      handleTypedAnswer(input.value);
    });
  }

  function handleMcChoice(index) {
    const opt = quizState.options[index];
    if (!opt) return;
    if (opt.isCorrect) {
      quizState.step = 'rate';
      renderQuizModal();
    } else {
      quizState.wrongIndices.add(index);
      renderQuizModal();
    }
  }

  function handleTypedAnswer(rawValue) {
    const guess = rawValue.trim().toLowerCase();
    const answer = quizState.word.word.trim().toLowerCase();
    if (!guess) return;

    if (guess === answer) {
      quizState.step = 'rate';
      quizState.typeError = '';
      document.activeElement?.blur?.();
      renderQuizModal();
    } else {
      quizState.typeError = 'Chưa chính xác — nghe lại (Space) và thử gõ lại nhé!';
      renderQuizModal();
    }
  }

  function finishQuizWithSRS(rating) {
    const { target, word } = quizState;
    if (!target || !word) return;

    window.SRSApp?.rateWordById?.(word.id, rating);

    const room = gameState.rooms[target.aptId];
    if (room) {
      room.furniture[target.slotKey] = target.nextLevel;
      room.satisfactionBonus = Math.min(12, (room.satisfactionBonus || 0) + 4);
      saveGameState();
    }

    const sx = target.slot.x + target.slot.w / 2;
    const sy = target.slot.y + target.slot.h / 2;
    spawnSparkles(sx, sy, 24);

    const tenant = residents.find(r => r.homeApt === target.aptId);
    if (tenant && tenant.state !== 'sleeping') {
      triggerBubble(tenant, 'heart', 3.8);
    }

    const meta = FURNITURE_META[target.slotKey];
    showMiniToast(`✨ Đã lắp ${meta.name} Lv.${target.nextLevel} cho Phòng ${target.aptId}!`);
    closeFurnitureQuiz();
  }

  // ---------------- MODAL MỞ KHÓA CĂN HỘ & MỜI CƯ DÂN ----------------
  const roomActionEls = {
    modal: document.getElementById('modalRoomAction'),
    title: document.getElementById('roomActionTitle'),
    body: document.getElementById('roomActionBody'),
    btnClose: document.getElementById('btnCloseRoomAction'),
    btnCancel: document.getElementById('btnCancelRoomAction'),
    btnConfirm: document.getElementById('btnConfirmRoomAction')
  };

  let pendingRoomAction = null;

  function openRoomActionModal(hit) {
    pendingRoomAction = hit;
    const apt = hit.apt;

    if (hit.type === 'unlock') {
      const canAfford = gameState.coins >= apt.unlockCost;
      roomActionEls.title.textContent = `🔓 Mở khóa Phòng ${apt.label}`;
      roomActionEls.body.innerHTML = `
        <p>Mở khóa căn hộ <strong>Phòng ${apt.label}</strong> ở Tầng ${apt.floor + 1} để tự tay bày biện nội thất bằng từ vựng và đón thêm cư dân mới.</p>
        <div class="room-action-cost">🪙 Chi phí: ${apt.unlockCost} xu (Hiện có: ${Math.floor(gameState.coins)} xu)</div>
      `;
      roomActionEls.btnConfirm.textContent = canAfford ? `Mở khóa (${apt.unlockCost} xu)` : 'Chưa đủ xu';
      roomActionEls.btnConfirm.disabled = !canAfford;
    } else if (hit.type === 'invite') {
      const candidate = RESIDENT_PROFILES.find(p => p.id === apt.candidateId);
      const canAfford = gameState.coins >= apt.inviteCost;
      roomActionEls.title.textContent = `👋 Mời cư dân vào Phòng ${apt.label}`;
      roomActionEls.body.innerHTML = `
        <p>Mời <strong>${candidate?.name || 'Cư dân mới'}</strong> (${candidate?.role || 'Người thuê'}) chuyển vào <strong>Phòng ${apt.label}</strong>.</p>
        <p style="margin-top:6px; color:#8C7A70;">Dự kiến tiền thuê ban đầu: <strong>🪙 ${getRoomRent(apt.id)} xu / 30 giây</strong> (tăng thêm khi bạn lắp nội thất).</p>
        <div class="room-action-cost">🪙 Chi phí mời: ${apt.inviteCost} xu (Hiện có: ${Math.floor(gameState.coins)} xu)</div>
      `;
      roomActionEls.btnConfirm.textContent = canAfford ? `Mời vào ở (${apt.inviteCost} xu)` : 'Chưa đủ xu';
      roomActionEls.btnConfirm.disabled = !canAfford;
    }

    roomActionEls.modal.classList.remove('hidden');
  }

  function closeRoomActionModal() {
    pendingRoomAction = null;
    roomActionEls.modal.classList.add('hidden');
  }

  function confirmRoomAction() {
    if (!pendingRoomAction) return;
    const { type, apt } = pendingRoomAction;
    const r = gameState.rooms[apt.id];

    if (type === 'unlock' && !r.unlocked && gameState.coins >= apt.unlockCost) {
      gameState.coins -= apt.unlockCost;
      r.unlocked = true;
      saveGameState();
      updateCoinsHud();
      spawnSparkles(apt.x + apt.w / 2, apt.y + apt.h / 2, 28);
      showMiniToast(`🎉 Đã mở khóa Phòng ${apt.label}!`);
    } else if (type === 'invite' && r.unlocked && !r.occupied && gameState.coins >= apt.inviteCost) {
      gameState.coins -= apt.inviteCost;
      r.occupied = true;
      r.rentTimer = 0;
      saveGameState();
      updateCoinsHud();
      spawnInvitedResident(apt);
      spawnSparkles(apt.x + apt.w / 2, apt.y + apt.h / 2, 22);
      const candidate = RESIDENT_PROFILES.find(p => p.id === apt.candidateId);
      showMiniToast(`🏡 ${candidate?.name || 'Cư dân mới'} đang dọn vào Phòng ${apt.label}!`);
    }

    closeRoomActionModal();
  }

  // ---------------- TƯƠNG TÁC CHUỘT & PHÍM TẮT ----------------
  function bindInteractions() {
    canvas.style.cursor = 'grab';

    canvas.addEventListener('pointerdown', e => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const hitBtn = uiButtons.find(b => mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h);
      if (hitBtn) {
        camera.userMoved = true;
        if (hitBtn.id === 'zoomIn') camera.targetZoom *= 1.16;
        else if (hitBtn.id === 'zoomOut') camera.targetZoom /= 1.16;
        else if (hitBtn.id === 'reset') {
          camera.userMoved = false;
          fitCameraToScreen(false);
        }
        clampCamera();
        return;
      }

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
        const moveDist = Math.hypot(e.clientX - camera.dragStartX, e.clientY - camera.dragStartY);
        camera.dragMoved = Math.max(camera.dragMoved, moveDist);
        if (moveDist > 4) {
          camera.userMoved = true;
          camera.targetX = camera.camStartX - (e.clientX - camera.dragStartX) / camera.zoom;
          camera.targetY = camera.camStartY - (e.clientY - camera.dragStartY) / camera.zoom;
          clampCamera();
        }
        return;
      }

      const worldPt = screenToWorld(mx, my);
      hoveredTarget = hitTestWorld(worldPt.x, worldPt.y);
      const onUiBtn = uiButtons.some(b => mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h);
      canvas.style.cursor = hoveredTarget || onUiBtn ? 'pointer' : 'grab';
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
        if (hit?.type === 'slot') openFurnitureQuiz(hit);
        else if (hit?.type === 'unlock' || hit?.type === 'invite') openRoomActionModal(hit);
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
      fitCameraToScreen(false);
    });

    quizEls.btnClose?.addEventListener('click', closeFurnitureQuiz);
    quizEls.modal?.addEventListener('click', e => {
      if (e.target === quizEls.modal) closeFurnitureQuiz();
    });
    quizEls.btnSpeak?.addEventListener('click', () => {
      if (quizState.word) window.SRSApp?.speak?.(quizState.word.word);
    });
    quizEls.modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        quizState.mode = btn.dataset.quizMode;
        quizState.typeError = '';
        renderQuizModal();
      });
    });

    roomActionEls.btnClose?.addEventListener('click', closeRoomActionModal);
    roomActionEls.btnCancel?.addEventListener('click', closeRoomActionModal);
    roomActionEls.btnConfirm?.addEventListener('click', confirmRoomAction);
    roomActionEls.modal?.addEventListener('click', e => {
      if (e.target === roomActionEls.modal) closeRoomActionModal();
    });

    window.addEventListener('keydown', e => {
      if (!roomActionEls.modal.classList.contains('hidden')) {
        if (e.key === 'Escape') closeRoomActionModal();
        else if (e.key === 'Enter' && !roomActionEls.btnConfirm.disabled) confirmRoomAction();
        return;
      }

      if (!quizState.open) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        closeFurnitureQuiz();
        return;
      }

      const inTextInput = document.activeElement?.id === 'quizTypeInput';

      if (e.code === 'Space') {
        const allowSpeakInInput = !inTextInput || !quizState.word?.word.includes(' ');
        if (allowSpeakInInput) {
          e.preventDefault();
          if (quizState.word) window.SRSApp?.speak?.(quizState.word.word);
          return;
        }
      }

      if (['1', '2', '3', '4'].includes(e.key)) {
        if (quizState.step === 'rate') {
          e.preventDefault();
          finishQuizWithSRS(Number(e.key));
        } else if (quizState.step === 'answer' && quizState.mode === 'mc') {
          e.preventDefault();
          handleMcChoice(Number(e.key) - 1);
        }
      }
    });

    window.addEventListener('srs:wordReviewed', e => {
      const rating = e.detail?.rating || 3;
      const awake = residents.filter(r => r.state !== 'sleeping');
      if (!awake.length) return;
      const lucky = awake[Math.floor(Math.random() * awake.length)];
      triggerBubble(lucky, rating >= 3 ? 'heart' : 'coffee', 3.5);
    });
  }

  // ---------------- VÒNG LẶP 60FPS ----------------
  let lastTime = performance.now();

  function update(dt) {
    const lerp = 1 - Math.exp(-12 * dt);
    camera.x += (camera.targetX - camera.x) * lerp;
    camera.y += (camera.targetY - camera.y) * lerp;
    camera.zoom += (camera.targetZoom - camera.zoom) * lerp;

    clouds.forEach(c => {
      c.x += c.speed * dt;
      if (c.x > WORLD.width + 180) c.x = -160;
    });

    puffTimer -= dt;
    if (puffTimer <= 0) {
      puffTimer = 1.1;
      chimneyPuffs.push({ x: WORLD.buildingX + WORLD.buildingW - 129, y: FLOOR_Y[2] - WORLD.floorH - 96, r: 6, age: 0, maxAge: 3.4 });
    }
    for (let i = chimneyPuffs.length - 1; i >= 0; i--) {
      const p = chimneyPuffs[i];
      p.age += dt;
      p.y -= 14 * dt;
      p.x += Math.sin(p.age * 2) * 5 * dt + 4 * dt;
      p.r += 3.2 * dt;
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
    drawBuildingShell(time);
    drawGroundFloor();
    drawApartments();
    drawStairwell();
    drawFloorDividers();

    const sortedResidents = [...residents].sort((a, b) => a.y - b.y);
    sortedResidents.forEach(res => drawResident(res, time));
    drawSparklesAndCoins();

    ctx.restore();
    drawCameraControls();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render(now / 1000);
    requestAnimationFrame(loop);
  }

  loadGameState();
  initResidentsFromState();
  updateCoinsHud();
  syncCanvasSize(true);
  window.addEventListener('resize', () => syncCanvasSize(false));
  bindInteractions();

  window.ApartmentGame = {
    getState: () => gameState,
    apartments: APARTMENTS,
    residents,
    resetCamera: () => {
      camera.userMoved = false;
      fitCameraToScreen(false);
    }
  };

  requestAnimationFrame(loop);
})();

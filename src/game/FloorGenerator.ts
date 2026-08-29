import { CustomGameConfig, FloorData, InteractiveObject, MonsterEntity, MultiplayerConfig, Quest } from '../types';

export interface GridTile {
  x: number;
  z: number;
  isWall: boolean;
  isDoor: boolean;
  hasLight: boolean;
  lightFlicker: boolean;
  textureType: 'wall' | 'floor' | 'ceiling' | 'door' | 'elevator';
  surfaceType: 'concrete' | 'metal' | 'wood' | 'dirt' | 'tile' | 'carpet';
  hazard?: 'none' | 'leaking_pipe' | 'broken_floor';
}

export interface GeneratedFloor {
  id: string;
  data: FloorData;
  grid: GridTile[][];
  size: number;
  startX: number;
  startZ: number;
  elevatorX: number;
  elevatorZ: number;
  interactiveObjects: InteractiveObject[];
  monsters: MonsterEntity[];
}

export class FloorGenerator {
  public static generateFloor(
    floorNumber: number,
    customConfig?: CustomGameConfig,
    mpConfig?: MultiplayerConfig
  ): GeneratedFloor {
    const floorId = `floor_${floorNumber}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const isMultiplayer = mpConfig && mpConfig.mode !== 'solo' && mpConfig.playerCount > 1;
    const baseSize = 16 + Math.floor(floorNumber * 0.8);
    const size = isMultiplayer ? Math.max(24 + (mpConfig?.playerCount || 2) * 3, baseSize) : baseSize;
    const grid: GridTile[][] = [];

    // Determine base theme surface
    let defaultSurface: GridTile['surfaceType'] = 'concrete';
    if (floorNumber % 5 === 1) defaultSurface = 'concrete';
    else if (floorNumber % 5 === 2) defaultSurface = 'carpet';
    else if (floorNumber % 5 === 3) defaultSurface = 'tile';
    else if (floorNumber % 5 === 4) defaultSurface = 'wood';
    else defaultSurface = 'dirt';

    const startX = 2;
    const startZ = 2;

    // Initialize wall grid with procedural material zones
    for (let r = 0; r < size; r++) {
      grid[r] = [];
      for (let c = 0; c < size; c++) {
        const isOuter = r === 0 || r === size - 1 || c === 0 || c === size - 1;
        let tileSurface: GridTile['surfaceType'] = defaultSurface;

        // Elevator exit zone uses metal grating
        if (Math.abs(c - (size - 3)) <= 1 && Math.abs(r - (size - 3)) <= 1) {
          tileSurface = 'metal';
        } else if (Math.abs(c - startX) <= 1 && Math.abs(r - startZ) <= 1) {
          tileSurface = 'carpet'; // Soft plush entrance carpet
        } else if ((c + r) % 8 === 0) {
          tileSurface = 'tile';
        } else if ((c * 2 + r) % 9 === 0) {
          tileSurface = 'wood';
        }

        grid[r][c] = {
          x: c,
          z: r,
          isWall: isOuter,
          isDoor: false,
          hasLight: false,
          lightFlicker: Math.random() < 0.3,
          textureType: isOuter ? 'wall' : 'floor',
          surfaceType: tileSurface,
          hazard: 'none',
        };
      }
    }

    // Procedural Carving of Large & Small Room Variants with Low-Density spacious corridors
    // 1. Fill interior with walls first (except outer borders)
    for (let r = 1; r < size - 1; r++) {
      for (let c = 1; c < size - 1; c++) {
        grid[r][c].isWall = true;
      }
    }

    interface Room {
      x: number;
      z: number;
      w: number;
      h: number;
    }

    const rooms: Room[] = [];

    // Force a start room around spawn area
    const startRoom: Room = { x: 1, z: 1, w: 4, h: 4 };
    rooms.push(startRoom);

    // Carve start room
    for (let r = startRoom.z; r < startRoom.z + startRoom.h; r++) {
      for (let c = startRoom.x; c < startRoom.x + startRoom.w; c++) {
        if (grid[r] && grid[r][c]) {
          grid[r][c].isWall = false;
        }
      }
    }

    // Place 3 to 6 random Large and Small Room variants depending on floor size
    const roomCount = Math.max(3, Math.floor(size / 4));
    for (let i = 0; i < roomCount; i++) {
      // Large (5x5 to 6x6) or Small (3x3 to 4x4) room variants
      const isLarge = Math.random() < 0.45;
      const w = isLarge ? Math.floor(Math.random() * 2) + 5 : Math.floor(Math.random() * 2) + 3;
      const h = isLarge ? Math.floor(Math.random() * 2) + 5 : Math.floor(Math.random() * 2) + 3;

      const rx = Math.floor(Math.random() * (size - w - 2)) + 1;
      const rz = Math.floor(Math.random() * (size - h - 2)) + 1;

      const newRoom: Room = { x: rx, z: rz, w, h };
      rooms.push(newRoom);

      // Carve room tiles
      for (let r = rz; r < rz + h; r++) {
        for (let c = rx; c < rx + w; c++) {
          if (grid[r] && grid[r][c]) {
            grid[r][c].isWall = false;
          }
        }
      }
    }

    // Connect rooms sequentially with spacious (2m wide) open corridors
    for (let i = 0; i < rooms.length - 1; i++) {
      const r1 = rooms[i];
      const r2 = rooms[i + 1];

      const cx1 = Math.floor(r1.x + r1.w / 2);
      const cz1 = Math.floor(r1.z + r1.h / 2);
      const cx2 = Math.floor(r2.x + r2.w / 2);
      const cz2 = Math.floor(r2.z + r2.h / 2);

      // Horizontal corridors
      const xStart = Math.min(cx1, cx2);
      const xEnd = Math.max(cx1, cx2);
      for (let x = xStart; x <= xEnd; x++) {
        if (grid[cz1] && grid[cz1][x]) grid[cz1][x].isWall = false;
        if (grid[cz1 + 1] && grid[cz1 + 1][x] && cz1 + 1 < size - 1) grid[cz1 + 1][x].isWall = false;
      }

      // Vertical corridors
      const zStart = Math.min(cz1, cz2);
      const zEnd = Math.max(cz1, cz2);
      for (let z = zStart; z <= zEnd; z++) {
        if (grid[z] && grid[z][cx2]) grid[z][cx2].isWall = false;
        if (grid[z] && grid[z][cx2 + 1] && cx2 + 1 < size - 1) grid[z][cx2 + 1].isWall = false;
      }
    }

    // Connect last room to elevator corridor to guarantee exit route is never blocked
    const lastRoom = rooms[rooms.length - 1];
    const lcx = Math.floor(lastRoom.x + lastRoom.w / 2);
    const lcz = Math.floor(lastRoom.z + lastRoom.h / 2);
    const elx = size - 3;
    const elz = size - 3;

    for (let x = Math.min(lcx, elx); x <= Math.max(lcx, elx); x++) {
      if (grid[lcz] && grid[lcz][x]) grid[lcz][x].isWall = false;
      if (grid[lcz + 1] && grid[lcz + 1][x] && lcz + 1 < size - 1) grid[lcz + 1][x].isWall = false;
    }
    for (let z = Math.min(lcz, elz); z <= Math.max(lcz, elz); z++) {
      if (grid[z] && grid[z][elx]) grid[z][elx].isWall = false;
      if (grid[z] && grid[z][elx + 1] && elx + 1 < size - 1) grid[z][elx + 1].isWall = false;
    }

    // Clear 3x3 spawn area
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (grid[startZ + dr] && grid[startZ + dr][startX + dc]) {
          grid[startZ + dr][startX + dc].isWall = false;
        }
      }
    }

    // Small Grey Elevator Room & Long Corridor Generation
    const elevatorX = size - 2;
    const elevatorZ = size - 2;

    // Small 2x2 Grey Elevator Room
    for (let dr = -1; dr <= 0; dr++) {
      for (let dc = -1; dc <= 0; dc++) {
        const er = elevatorZ + dr;
        const ec = elevatorX + dc;
        if (grid[er] && grid[er][ec]) {
          grid[er][ec].isWall = false;
          grid[er][ec].textureType = 'elevator';
          grid[er][ec].surfaceType = 'metal';
          grid[er][ec].hasLight = true;
        }
      }
    }

    // Long Corridor leading to Elevator Room
    const corridorRow = elevatorZ - 1;
    const corridorStartCol = Math.max(2, size - 10);
    for (let c = corridorStartCol; c <= size - 3; c++) {
      if (grid[corridorRow] && grid[corridorRow][c]) {
        grid[corridorRow][c].isWall = false;
        grid[corridorRow][c].surfaceType = 'metal';
        if (grid[corridorRow - 1] && grid[corridorRow - 1][c] && c < size - 3) {
          grid[corridorRow - 1][c].isWall = true;
        }
        if (grid[corridorRow + 1] && grid[corridorRow + 1][c] && c < size - 3) {
          grid[corridorRow + 1][c].isWall = true;
        }
      }
    }

    // Collect free floor spots and prioritize wall-adjacent spots for organized crate/puzzle placement
    const freeSpots: { x: number; z: number }[] = [];
    const wallAdjacentSpots: { x: number; z: number }[] = [];

    for (let r = 1; r < size - 1; r++) {
      for (let c = 1; c < size - 1; c++) {
        if (!grid[r][c].isWall && (r !== startZ || c !== startX) && (r !== elevatorZ || c !== elevatorX)) {
          const isNearWall =
            (grid[r - 1] && grid[r - 1][c].isWall) ||
            (grid[r + 1] && grid[r + 1][c].isWall) ||
            (grid[r] && grid[r][c - 1] && grid[r][c - 1].isWall) ||
            (grid[r] && grid[r][c + 1] && grid[r][c + 1].isWall);

          if (isNearWall) {
            wallAdjacentSpots.push({ x: c, z: r });
          } else {
            freeSpots.push({ x: c, z: r });
          }
        }
      }
    }

    // Shuffle both spot pools
    for (let i = freeSpots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [freeSpots[i], freeSpots[j]] = [freeSpots[j], freeSpots[i]];
    }
    for (let i = wallAdjacentSpots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wallAdjacentSpots[i], wallAdjacentSpots[j]] = [wallAdjacentSpots[j], wallAdjacentSpots[i]];
    }

    // Helper to get a clean organized spot (prioritizing wall perimeter)
    const getCleanSpot = () => wallAdjacentSpots.pop() || freeSpots.pop();

    // Assign light sources sparingly
    const allSpots = [...wallAdjacentSpots, ...freeSpots];
    const numLights = Math.max(2, Math.floor((size * size) / 35 - floorNumber * 0.4));
    for (let i = 0; i < Math.min(numLights, allSpots.length); i++) {
      const spot = allSpots[i];
      grid[spot.z][spot.x].hasLight = true;
    }

    // No damage hazard tiles (leaking pipes & broken floors removed per user request)
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        grid[r][c].hazard = 'none';
      }
    }

    // Quests Generation (using organized spots)
    const quests = this.getQuestsForFloor(floorNumber, wallAdjacentSpots.length > 0 ? wallAdjacentSpots : freeSpots);

    // Interactive Objects
    const interactiveObjects: InteractiveObject[] = [];

    // Elevator object
    interactiveObjects.push({
      id: `elevator_f${floorNumber}`,
      x: elevatorX,
      z: elevatorZ,
      type: 'elevator',
      label: 'Extraction Elevator Gate [Extract 3 Core Relics to Power Elevator]',
      interacted: false,
    });

    // 3 Core Relics required to empower the elevator
    for (let r = 0; r < 3; r++) {
      const relicSpot = getCleanSpot();
      if (relicSpot) {
        interactiveObjects.push({
          id: `relic_f${floorNumber}_${r}`,
          x: relicSpot.x,
          z: relicSpot.z,
          type: 'core_relic',
          label: `💎 Aetherial Core Relic #${r + 1} [Extract to Power Elevator]`,
          interacted: false,
        });
      }
    }

    // Quest Targets
    quests.forEach((q, idx) => {
      if (q.targetX !== undefined && q.targetZ !== undefined) {
        let objType: InteractiveObject['type'] = 'quest_target';
        let label = q.title;

        if (q.type === 'restore_fuse' || q.type === 'fix_generator') objType = 'fuse_box';
        else if (q.type === 'burn_sigil' || q.type === 'purify_altar') objType = 'altar';
        else if (q.type === 'fix_steam_valve') objType = 'steam_valve';

        interactiveObjects.push({
          id: `quest_obj_${q.id}_${idx}`,
          x: q.targetX,
          z: q.targetZ,
          type: objType,
          label: label,
          interacted: false,
          questId: q.id,
        });
      }
    });

    // Loot Crates & Essential Quest Items
    const lootItems: Array<'battery' | 'sanity_pills' | 'lighter' | 'incense' | 'sacred_cross' | 'motion_tracker' | 'xray_goggles' | 'fuse' | 'keycard' | 'wrench' | 'tape'> = [];

    // Guaranteed required quest item in a supply crate if needed
    if (floorNumber === 1) {
      lootItems.push('fuse', 'keycard', 'xray_goggles', 'battery', 'sanity_pills', 'sacred_cross');
    } else if (floorNumber === 2) {
      lootItems.push('wrench', 'xray_goggles', 'incense', 'battery', 'sanity_pills', 'lighter');
    } else if (floorNumber === 3) {
      lootItems.push('tape', 'keycard', 'xray_goggles', 'battery', 'sanity_pills', 'sacred_cross');
    } else {
      lootItems.push('battery', 'sanity_pills', 'lighter', 'xray_goggles', 'incense', 'sacred_cross', 'motion_tracker');
    }

    const numLootCrates = Math.min(5, Math.max(3, Math.floor((freeSpots.length + wallAdjacentSpots.length) / 8)));
    for (let i = 0; i < numLootCrates; i++) {
      const spot = getCleanSpot();
      if (!spot) break;

      const itemGiven = lootItems[i % lootItems.length];

      interactiveObjects.push({
        id: `loot_crate_f${floorNumber}_${i}_${Math.random().toString(36).substring(2, 7)}`,
        x: spot.x,
        z: spot.z,
        type: 'loot_crate',
        label: `Supply Crate [Contains ${itemGiven.replace('_', ' ')}]`,
        interacted: false,
        itemGiven,
      });
    }

    // Readable Lore Notes & Memory Echoes
    const noteSpot = getCleanSpot();
    if (noteSpot) {
      const noteInfo = this.getLoreNoteForFloor(floorNumber);
      interactiveObjects.push({
        id: `note_f${floorNumber}`,
        x: noteSpot.x,
        z: noteSpot.z,
        type: 'note',
        label: `Research Journal #${floorNumber}: ${noteInfo.title}`,
        interacted: false,
        noteTitle: noteInfo.title,
        noteText: noteInfo.text,
      });
    }

    const echoSpot = getCleanSpot();
    if (echoSpot) {
      const echoInfo = this.getMemoryEchoForFloor(floorNumber);
      interactiveObjects.push({
        id: `echo_f${floorNumber}`,
        x: echoSpot.x,
        z: echoSpot.z,
        type: 'note',
        label: `🧠 Memory Echo Artifact: ${echoInfo.title}`,
        interacted: false,
        noteTitle: `[MEMORY ECHO] ${echoInfo.title}`,
        noteText: echoInfo.text,
      });
    }

    // Secret Rooms & Fake Walls Generation (1-2 Secret Sanctuaries per Floor)
    const secretRoomCount = Math.min(2, 1 + Math.floor(floorNumber / 5));
    for (let s = 0; s < secretRoomCount; s++) {
      if (freeSpots.length < 4) break;

      // Find an interior wall tile with an adjacent open tile
      let secretWallSpot: { x: number; z: number } | null = null;
      let secretRoomSpot: { x: number; z: number } | null = null;

      for (let r = 2; r < size - 2; r++) {
        for (let c = 2; c < size - 2; c++) {
          if (grid[r][c].isWall) {
            // Check adjacent open tiles
            if (grid[r][c - 1] && !grid[r][c - 1].isWall && grid[r][c + 1] && grid[r][c + 1].isWall) {
              secretWallSpot = { x: c, z: r };
              secretRoomSpot = { x: c + 1, z: r };
              break;
            } else if (grid[r - 1] && !grid[r - 1][c].isWall && grid[r + 1] && grid[r + 1][c].isWall) {
              secretWallSpot = { x: c, z: r };
              secretRoomSpot = { x: c, z: r + 1 };
              break;
            }
          }
        }
        if (secretWallSpot) break;
      }

      if (secretWallSpot && secretRoomSpot) {
        const secretId = `secret_wall_f${floorNumber}_${s}`;

        // Clear the secret room tile behind the wall
        grid[secretRoomSpot.z][secretRoomSpot.x].isWall = false;
        grid[secretRoomSpot.z][secretRoomSpot.x].surfaceType = 'tile';
        grid[secretRoomSpot.z][secretRoomSpot.x].hasLight = true;

        // Place Fake Illusion Wall
        interactiveObjects.push({
          id: secretId,
          x: secretWallSpot.x,
          z: secretWallSpot.z,
          type: 'secret_wall',
          label: '🔍 Mysterious Cracked Illusion Wall [Find Environmental Clue / Switch]',
          interacted: false,
        });

        // Place Environmental Clue / Stone Lever nearby in a free corridor spot
        const clueSpot = freeSpots.pop()!;
        const clueTypes = [
          '🗿 Ancient Stone Rune Lever',
          '🔥 Loose Brick Bracket Mechanism',
          '⚡ Resonant Circuit Switch',
          '🔮 Floating Crystal Orb Pedestal',
        ];
        const clueLabel = clueTypes[s % clueTypes.length];

        interactiveObjects.push({
          id: `secret_lever_f${floorNumber}_${s}`,
          x: clueSpot.x,
          z: clueSpot.z,
          type: 'secret_lever',
          label: `${clueLabel} [Interact to Unseal Secret Wall #${s + 1}]`,
          interacted: false,
          linkedSecretId: secretId,
        });

        // Inside the Secret Room: Sanity Altar & Rare Weapon/Equipment Cache
        const rareWeapons: Array<'shotgun' | 'emp_grenade' | 'uv_flashlight' | 'tactical_armor' | 'adrenaline_shot'> = [
          'shotgun',
          'emp_grenade',
          'uv_flashlight',
          'tactical_armor',
          'adrenaline_shot',
        ];
        const weaponGiven = rareWeapons[(floorNumber + s) % rareWeapons.length];

        interactiveObjects.push({
          id: `secret_altar_f${floorNumber}_${s}`,
          x: secretRoomSpot.x,
          z: secretRoomSpot.z,
          type: 'sanity_altar',
          label: '✨ Ancient Sanctuary Altar [Restores 50% Sanity & Purifies Aura]',
          interacted: false,
        });

        interactiveObjects.push({
          id: `secret_chest_f${floorNumber}_${s}`,
          x: secretRoomSpot.x,
          z: secretRoomSpot.z,
          type: 'weapon_chest',
          label: `🗡️ Secret Armory Cache [Contains ${weaponGiven.toUpperCase().replace('_', ' ')}]`,
          interacted: false,
          itemGiven: weaponGiven,
        });

        // Secret Lore Manuscript
        interactiveObjects.push({
          id: `secret_note_f${floorNumber}_${s}`,
          x: secretRoomSpot.x,
          z: secretRoomSpot.z,
          type: 'note',
          label: `📜 Sanctuary Vault Scroll #${s + 1}`,
          interacted: false,
          noteTitle: `Sanctuary Manuscript - Floor ${floorNumber}`,
          noteText: `You have unsealed a secret research sanctuary! The ancient glowing runes in this chamber shield your mind from hallucinations and ward off shadow stalkers. Use the armory cache to defend yourself.`,
        });
      }
    }

    // Procedural Interactive Doors Generation at Corridor Choke Points
    let doorCount = 0;
    const maxDoors = Math.min(8, 3 + Math.floor(floorNumber * 0.35));
    for (let r = 2; r < size - 2; r++) {
      for (let c = 2; c < size - 2; c++) {
        if (doorCount >= maxDoors) break;
        if (!grid[r][c].isWall && !grid[r][c].isDoor) {
          // Check if this tile is a corridor choke point (walls on left/right OR top/bottom)
          const isHorizChoke = grid[r][c - 1]?.isWall && grid[r][c + 1]?.isWall && !grid[r - 1][c]?.isWall && !grid[r + 1][c]?.isWall;
          const isVertChoke = grid[r - 1][c]?.isWall && grid[r + 1][c]?.isWall && !grid[r][c - 1]?.isWall && !grid[r][c + 1]?.isWall;

          if (isHorizChoke || isVertChoke) {
            // Avoid spawn and elevator zones
            if (Math.abs(c - startX) > 2 || Math.abs(r - startZ) > 2) {
              if (Math.abs(c - elevatorX) > 2 || Math.abs(r - elevatorZ) > 2) {
                grid[r][c].isDoor = true;
                const isLockedDoor = doorCount % 3 === 2;
                interactiveObjects.push({
                  id: `door_f${floorNumber}_${r}_${c}`,
                  x: c,
                  z: r,
                  type: 'door',
                  label: isLockedDoor
                    ? `🔒 Heavy Security Door [LOCKED - Requires Master Keycard / Lockpick]`
                    : `🚪 Heavy Reinforced Corridor Door [Press E / Click to Open / Close]`,
                  interacted: false,
                  isOpen: false,
                  isLocked: isLockedDoor,
                  doorAngle: 0,
                });
                doorCount++;
              }
            }
          }
        }
      }
    }

    // Hiding Lockers & Combination Safes (organized against wall perimeters)
    const lockerCount = Math.min(2, 1 + Math.floor(floorNumber / 6));
    for (let l = 0; l < lockerCount; l++) {
      const spot = getCleanSpot();
      if (!spot) break;
      interactiveObjects.push({
        id: `locker_f${floorNumber}_${l}`,
        x: spot.x,
        z: spot.z,
        type: 'locker',
        label: `🗄️ Metal Storage Locker [Press E to Step Inside & Hide from Stalkers]`,
        interacted: false,
        isOpen: false,
      });
    }

    // Combination Floor Safe
    const safeSpot = getCleanSpot();
    if (safeSpot) {
      const generatedCode = Math.floor(100 + Math.random() * 899).toString();
      interactiveObjects.push({
        id: `safe_f${floorNumber}`,
        x: safeSpot.x,
        z: safeSpot.z,
        type: 'safe',
        label: `🔐 Reinforced Floor Safe [3-Digit Combo: Code clues found in lore notes]`,
        interacted: false,
        isOpen: false,
        safeCode: generatedCode,
        itemGiven: 'adrenaline_shot',
      });
    }

    // Procedural Corridor Clutter (Minimal and tidy corner decorations)
    const clutterTypes: Array<{ type: 'chair' | 'barrel' | 'light' | 'cabinet'; label: string }> = [
      { type: 'chair', label: '🪑 Metal Hospital Chair' },
      { type: 'barrel', label: '🛢️ Industrial Fuel Drum' },
      { type: 'light', label: '💡 Overhead Cage Lamp' },
      { type: 'cabinet', label: '🗄️ Metal Filing Cabinet' },
    ];
    const clutterCount = Math.min(2, Math.floor((freeSpots.length + wallAdjacentSpots.length) * 0.04));
    for (let cIdx = 0; cIdx < clutterCount; cIdx++) {
      const spot = getCleanSpot();
      if (!spot) break;
      const selectClutter = clutterTypes[Math.floor(Math.random() * clutterTypes.length)];
      interactiveObjects.push({
        id: `clutter_f${floorNumber}_${cIdx}`,
        x: spot.x,
        z: spot.z,
        type: 'clutter',
        clutterType: selectClutter.type,
        label: `${selectClutter.label}`,
        interacted: false,
      });
    }

    // Generate Monsters
    const monsters = this.generateMonstersForFloor(floorNumber, freeSpots, grid, size, startX, startZ, customConfig, mpConfig);

    // Metadata & Surface
    const themeInfo = this.getThemeForFloor(floorNumber);
    const floorData: FloorData = {
      floorNumber,
      name: themeInfo.name,
      theme: themeInfo.theme,
      surfaceType: themeInfo.surfaceType,
      wallColor: themeInfo.wallColor,
      floorColor: themeInfo.floorColor,
      ambientLightColor: themeInfo.ambientColor,
      ambientLightIntensity: Math.max(0.42, 0.65 - floorNumber * 0.008),
      gridSize: size,
      quests,
      monstersCount: monsters.length,
      darknessFactor: Math.min(0.95, 0.25 + floorNumber * 0.03),
      description: themeInfo.description,
    };

    return {
      id: floorId,
      data: floorData,
      grid,
      size,
      startX,
      startZ,
      elevatorX,
      elevatorZ,
      interactiveObjects,
      monsters,
    };
  }

  private static getThemeForFloor(floorNumber: number): {
    name: string;
    theme: FloorData['theme'];
    surfaceType: FloorData['surfaceType'];
    wallColor: string;
    floorColor: string;
    ambientColor: string;
    description: string;
  } {
    const themes: Record<number, ReturnType<typeof FloorGenerator['getThemeForFloor']>> = {
      1: { name: 'Floor 1: Subterranean Intake (Denial)', theme: 'industrial', surfaceType: 'concrete', wallColor: '#5a5a5a', floorColor: '#3d3d3d', ambientColor: '#708095', description: 'Subject 774 Intake. Damp concrete echoes with the humming of broken containment grids.' },
      2: { name: 'Floor 2: Abandoned Sanatorium Ward (Isolation)', theme: 'asylum', surfaceType: 'tile', wallColor: '#485e50', floorColor: '#2f3f35', ambientColor: '#5a7865', description: 'Cracked tiles stained with suppressed memories. The air smells of formaldehyde and old grief.' },
      3: { name: 'Floor 3: Pitch-Black Sector (Memory Loss)', theme: 'blackout', surfaceType: 'concrete', wallColor: '#404048', floorColor: '#282830', ambientColor: '#4e4e60', description: 'Complete power grid blackout. Darkness consumes physical geometry unless lit by your lantern.' },
      4: { name: 'Floor 4: Whispering Catacombs (Guilt)', theme: 'catacombs', surfaceType: 'dirt', wallColor: '#5c453c', floorColor: '#362822', ambientColor: '#6e5040', description: 'Unsettling subterranean dirt tunnels. Whispers of lost colleagues reverberate off stone.' },
      5: { name: 'Floor 5: Industrial Incinerator (Anger)', theme: 'industrial', surfaceType: 'metal', wallColor: '#5c3d3d', floorColor: '#3a2525', ambientColor: '#7a4d4d', description: 'Scorched iron grates glowing with embers of past regrets and failed research.' },
      6: { name: 'Floor 6: Erased Records Archive (Suppression)', theme: 'asylum', surfaceType: 'tile', wallColor: '#4a4d40', floorColor: '#2e3028', ambientColor: '#5e6350', description: 'Rusted file cabinets spilling erased subject histories. The truth is buried below.' },
      7: { name: 'Floor 7: Sludge Sub-Basement (Decay)', theme: 'catacombs', surfaceType: 'dirt', wallColor: '#3c4d46', floorColor: '#222d28', ambientColor: '#4d635a', description: 'Toxic drainage canals where inky entity sludge pools beneath the metal walkways.' },
      8: { name: 'Floor 8: Silent Burial Crypts (Mourning)', theme: 'catacombs', surfaceType: 'dirt', wallColor: '#4d3d4d', floorColor: '#2e222e', ambientColor: '#635063', description: 'Ancient memorial stone vaults. Heavy silence envelopes approaching shadow reapers.' },
      9: { name: 'Floor 9: Containment Vault 9 (Bargaining)', theme: 'lab', surfaceType: 'metal', wallColor: '#3d4d5a', floorColor: '#25303a', ambientColor: '#506375', description: 'Reinforced bio-hazard metal grids where the Resonance Core was first constructed.' },
      10: { name: 'Floor 10: Shadow Citadel Gate (Threshold)', theme: 'void', surfaceType: 'concrete', wallColor: '#3d3d52', floorColor: '#252538', ambientColor: '#525270', description: 'Halfway into the void. The line between reality and hallucination dissolves.' },
      11: { name: 'Floor 11: Blood Siren Chamber (Remorse)', theme: 'blood', surfaceType: 'concrete', wallColor: '#612525', floorColor: '#3d1616', ambientColor: '#8a3333', description: 'Walls drenched in crimson resonance. The siren call lures wanderers into traps.' },
      12: { name: 'Floor 12: Mind Void Chasm (Despair)', theme: 'void', surfaceType: 'metal', wallColor: '#2a2d3d', floorColor: '#181b28', ambientColor: '#3d4563', description: 'Floating steel catwalks suspended over endless abyssal dark.' },
      13: { name: 'Floor 13: Delusion Corridor (Hallucination)', theme: 'blackout', surfaceType: 'carpet', wallColor: '#3b384d', floorColor: '#211e30', ambientColor: '#554f73', description: 'Eerie plush carpets that dampen footsteps while shadowy phantoms shift in view.' },
      14: { name: 'Floor 14: Tormented Vault (Penance)', theme: 'bunker', surfaceType: 'concrete', wallColor: '#453a4d', floorColor: '#282030', ambientColor: '#5c4e66', description: 'Chambers bound with spectral chains where researchers sought to trap their guilt.' },
      15: { name: 'Floor 15: Soul Crucible (Judgment)', theme: 'void', surfaceType: 'tile', wallColor: '#2d3b4d', floorColor: '#1a2330', ambientColor: '#425773', description: 'Ancient porcelain tiles glowing with ethereal blue flame.' },
      16: { name: 'Floor 16: Mirror Realm (Self-Confrontation)', theme: 'blackout', surfaceType: 'concrete', wallColor: '#383b48', floorColor: '#20222d', ambientColor: '#515568', description: 'Pitch-black walls reflecting your own inner shadow back at you.' },
      17: { name: 'Floor 17: Abyssal Trenches (Surrender)', theme: 'catacombs', surfaceType: 'dirt', wallColor: '#203338', floorColor: '#101d21', ambientColor: '#335057', description: 'Subterranean deep ocean trench layout with bioluminescent lure entities.' },
      18: { name: 'Floor 18: Nightmare Core (Terror)', theme: 'blood', surfaceType: 'metal', wallColor: '#4d2020', floorColor: '#2e1010', ambientColor: '#733030', description: 'Grate floors dripping with heat. Horned dread lurkers wander the narrow corridors.' },
      19: { name: 'Floor 19: Sanctum of Echoes (Resolution)', theme: 'bunker', surfaceType: 'concrete', wallColor: '#383842', floorColor: '#202028', ambientColor: '#535363', description: 'The final barrier before the Core. The air vibrates with memory audio transcriptions.' },
      20: { name: 'Floor 20: The Resonance Core (Acceptance / Truth)', theme: 'void', surfaceType: 'metal', wallColor: '#423852', floorColor: '#261e33', ambientColor: '#63537d', description: 'The deep heart of the facility. Face the Dread Lurker and Nightmare Banshee.' },
      21: { name: 'Floor 21: Void Abyss Sanctum (Oblivion)', theme: 'blackout', surfaceType: 'tile', wallColor: '#1e1b4b', floorColor: '#0f172a', ambientColor: '#312e81', description: 'Surreal floating obsidian tiles enveloped in complete pitch blackness.' },
      22: { name: 'Floor 22: The Ultimate Resonance Core (Eternity / Final Boss)', theme: 'blood', surfaceType: 'metal', wallColor: '#450a0a', floorColor: '#180202', ambientColor: '#991b1b', description: 'The absolute lowest depth of the subterranean facility. Conquer the Apex Nightmare to seal the breach forever.' },
      23: { name: 'Floor 23: Cryogenic Frost Chambers (Surveillance)', theme: 'lab', surfaceType: 'metal', wallColor: '#1b2d3c', floorColor: '#101c26', ambientColor: '#48708c', description: 'Experimental cryogenic stasis halls covered in frost. Frozen, dormant specimens line the narrow, creaking catwalks.' },
      24: { name: 'Floor 24: Overgrown Decay Greenhouse (Chokehold)', theme: 'catacombs', surfaceType: 'dirt', wallColor: '#1b2c1b', floorColor: '#0f1a0f', ambientColor: '#325232', description: 'Rotting synthetic flora and wild roots break through concrete walls. Parasitic shadow vines choke out the remaining artificial sunlight.' },
      25: { name: 'Floor 25: Phantasmagoric Cathedral (Ascension)', theme: 'void', surfaceType: 'tile', wallColor: '#281e28', floorColor: '#150f15', ambientColor: '#4a324a', description: 'Unearthly stone arches and towering gothic columns rising into a purple void. Ethereal bells ring in the distance, summoning spirits.' },
      26: { name: 'Floor 26: Subterranean Lava Core (Inferno)', theme: 'blood', surfaceType: 'metal', wallColor: '#3a1505', floorColor: '#200800', ambientColor: '#702805', description: 'Raging thermal heat pumps and metal walkways floating above sulfurous volcanic magma vents. Sweat-inducing steam blinds players.' },
      27: { name: 'Floor 27: Haunted Clockwork Engine (Ticking)', theme: 'industrial', surfaceType: 'wood', wallColor: '#2e2417', floorColor: '#1d140a', ambientColor: '#51422d', description: 'Massive wooden floorboards creaking under the weight of gigantic, ticking copper gears and haunted clockwork machinery.' },
      28: { name: 'Floor 28: Infinite Asylum Loop (Delusion)', theme: 'asylum', surfaceType: 'tile', wallColor: '#3d4742', floorColor: '#212824', ambientColor: '#4f5e56', description: 'A mind-bending loop of abandoned hospital corridors where doors lead back into the same room. Unravel the final locks to escape.' },
    };

    return themes[floorNumber] || {
      name: `Floor ${floorNumber}: Subterranean Abyss`,
      theme: 'blood',
      surfaceType: 'concrete',
      wallColor: '#5c2222',
      floorColor: '#3a1212',
      ambientColor: '#803535',
      description: 'Deep subterranean horror. Stay in lit areas or perish.',
    };
  }

  private static getQuestsForFloor(floorNumber: number, freeSpots: { x: number; z: number }[]): Quest[] {
    const spot1 = freeSpots.pop() || { x: 5, z: 5 };
    const spot2 = freeSpots.pop() || { x: 8, z: 8 };

    if (floorNumber === 1) {
      return [
        {
          id: 'q_f1_fuse',
          type: 'restore_fuse',
          title: 'Restore Main Circuit Fuse',
          description: 'Search supply crates for a Generator Fuse, then insert it into the Circuit Breaker.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'fuse',
          targetX: spot1.x,
          targetZ: spot1.z,
        },
        {
          id: 'q_f1_card',
          type: 'find_keycard',
          title: 'Override Security Elevator Gate',
          description: 'Locate the Master Keycard in a supply crate to unbolt the elevator gate.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'keycard',
          targetX: spot2.x,
          targetZ: spot2.z,
        },
      ];
    } else if (floorNumber === 2) {
      return [
        {
          id: 'q_f2_valve',
          type: 'fix_steam_valve',
          title: 'Seal Scalding Steam Valve',
          description: 'Find a Heavy Wrench in supply crates and seal the leaking steam pipe.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'wrench',
          targetX: spot1.x,
          targetZ: spot1.z,
        },
        {
          id: 'q_f2_altar',
          type: 'purify_altar',
          title: 'Purify Corrupt Shadow Altar',
          description: 'Burn Sacred Incense or light matches at the shadow altar to break the elevator ward.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'incense',
          targetX: spot2.x,
          targetZ: spot2.z,
        },
      ];
    } else if (floorNumber === 3) {
      return [
        {
          id: 'q_f3_radio',
          type: 'decode_radio',
          title: 'Decode Emergency Audio Tape',
          description: 'Find the Radio Tape Cassette and play it in the central communication console.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'tape',
          targetX: spot1.x,
          targetZ: spot1.z,
        },
        {
          id: 'q_f3_staircase',
          type: 'unlock_staircase',
          title: 'Unlock Sub-Level Security Gate',
          description: 'Obtain Keycard #3 to disengage the mechanical gate lock.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'keycard',
          targetX: spot2.x,
          targetZ: spot2.z,
        },
      ];
    } else if (floorNumber === 4) {
      return [
        {
          id: 'q_f4_gen',
          type: 'fix_generator',
          title: 'Align Catacomb Fuel Generator',
          description: 'Search crates for a Heavy Wrench and realign the diesel fuel generator conduits.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'wrench',
          targetX: spot1.x,
          targetZ: spot1.z,
        },
        {
          id: 'q_f4_tapes',
          type: 'collect_tapes',
          title: 'Recover Whispering Audio Tape',
          description: 'Locate the lost research audio cassette in the dirt tunnels.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'tape',
          targetX: spot2.x,
          targetZ: spot2.z,
        },
      ];
    } else if (floorNumber === 5) {
      return [
        {
          id: 'q_f5_steam',
          type: 'fix_steam_valve',
          title: 'Vent Scorched Incinerator Pressure',
          description: 'Use a wrench to release scalding steam buildup before the sector overheats.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'wrench',
          targetX: spot1.x,
          targetZ: spot1.z,
        },
        {
          id: 'q_f5_sigil',
          type: 'burn_sigil',
          title: 'Ignite Furnace Warding Altar',
          description: 'Light Sacred Incense at the iron furnace altar to break the fire warding seal.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'incense',
          targetX: spot2.x,
          targetZ: spot2.z,
        },
      ];
    } else if (floorNumber === 6) {
      return [
        {
          id: 'q_f6_card',
          type: 'find_keycard',
          title: 'Obtain Archive Clearance Pass',
          description: 'Search record cabinets for the Archive Level-6 Security Badge.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'keycard',
          targetX: spot1.x,
          targetZ: spot1.z,
        },
        {
          id: 'q_f6_radio',
          type: 'decode_radio',
          title: 'Decrypt Subject Index Signal',
          description: 'Adjust frequency dials on the radio receiver to reveal the sector exit code.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          targetX: spot2.x,
          targetZ: spot2.z,
        },
      ];
    } else if (floorNumber === 7) {
      return [
        {
          id: 'q_f7_fuse',
          type: 'restore_fuse',
          title: 'Energize Sludge Sub-Pump',
          description: 'Insert a High-Voltage Fuse into the drainage control grid to drain entity sludge.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'fuse',
          targetX: spot1.x,
          targetZ: spot1.z,
        },
        {
          id: 'q_f7_valve',
          type: 'fix_steam_valve',
          title: 'Flush Toxic Miasma Valve',
          description: 'Turn the heavy emergency valve to clear toxic fumes from the lower catwalk.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'wrench',
          targetX: spot2.x,
          targetZ: spot2.z,
        },
      ];
    } else if (floorNumber === 8) {
      return [
        {
          id: 'q_f8_altar',
          type: 'purify_altar',
          title: 'Consecrate Burial Vault Shrine',
          description: 'Purify the ancient stone shrine with a Sacred Cross or Incense to appease the dead.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'sacred_cross',
          targetX: spot1.x,
          targetZ: spot1.z,
        },
        {
          id: 'q_f8_gate',
          type: 'unlock_staircase',
          title: 'Disengage Crypt Gate Latches',
          description: 'Locate Crypt Keycard #8 to unbolt the iron gate lock.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'keycard',
          targetX: spot2.x,
          targetZ: spot2.z,
        },
      ];
    } else if (floorNumber === 9) {
      return [
        {
          id: 'q_f9_gen',
          type: 'fix_generator',
          title: 'Overclock Vault Resonance Core',
          description: 'Repair the auxiliary turbine generator to supply emergency elevator power.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'wrench',
          targetX: spot1.x,
          targetZ: spot1.z,
        },
        {
          id: 'q_f9_card',
          type: 'find_keycard',
          title: 'Bypass Containment Lockout',
          description: 'Locate Bio-Hazard Level-9 Clearance Badge in supply crates.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'keycard',
          targetX: spot2.x,
          targetZ: spot2.z,
        },
      ];
    } else if (floorNumber === 10) {
      return [
        {
          id: 'q_f10_radio',
          type: 'decode_radio',
          title: 'Decode Threshold Citadel Frequency',
          description: 'Tune into the emergency distress frequency to disengage sector barrier.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          targetX: spot1.x,
          targetZ: spot1.z,
        },
        {
          id: 'q_f10_sigil',
          type: 'burn_sigil',
          title: 'Unseal Void Citadel Gateway',
          description: 'Offer Sacred Cross or Incense at the threshold altar.',
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: 'sacred_cross',
          targetX: spot2.x,
          targetZ: spot2.z,
        },
      ];
    } else {
      // Procedural dual quests for Floors 11-20+
      const questPairs = [
        [
          { type: 'purify_altar' as const, title: `Floor ${floorNumber}: Cleanse Sanctuary Altar`, req: 'sacred_cross' as const },
          { type: 'restore_fuse' as const, title: `Floor ${floorNumber}: Power Sector Damping Grid`, req: 'fuse' as const },
        ],
        [
          { type: 'fix_generator' as const, title: `Floor ${floorNumber}: Re-align Catwalk Gravity Core`, req: 'wrench' as const },
          { type: 'find_keycard' as const, title: `Floor ${floorNumber}: Abyssal Bridge Keycard`, req: 'keycard' as const },
        ],
        [
          { type: 'decode_radio' as const, title: `Floor ${floorNumber}: Decode Delusion Radio Signal`, req: 'tape' as const },
          { type: 'collect_tapes' as const, title: `Floor ${floorNumber}: Recover Hallucination Log Tape`, req: 'tape' as const },
        ],
        [
          { type: 'purify_altar' as const, title: `Floor ${floorNumber}: Unshackle Spectral Chains`, req: 'incense' as const },
          { type: 'unlock_staircase' as const, title: `Floor ${floorNumber}: Disengage Penance Gate`, req: 'keycard' as const },
        ],
      ];
      const pickPair = questPairs[floorNumber % questPairs.length];
      return [
        {
          id: `q_f${floorNumber}_1`,
          type: pickPair[0].type,
          title: pickPair[0].title,
          description: `Complete objective 1 using required tool or interaction at target terminal.`,
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: pickPair[0].req,
          targetX: spot1.x,
          targetZ: spot1.z,
        },
        {
          id: `q_f${floorNumber}_2`,
          type: pickPair[1].type,
          title: pickPair[1].title,
          description: `Complete objective 2 to unlock the elevator gate to descent further.`,
          completed: false,
          progress: 0,
          targetProgress: 1,
          itemRequired: pickPair[1].req,
          targetX: spot2.x,
          targetZ: spot2.z,
        },
      ];
    }
  }

  private static getLoreNoteForFloor(floorNumber: number): { title: string; text: string } {
    const notes: Record<number, { title: string; text: string }> = {
      1: {
        title: "Log #01: Dr. Vance - The Intake",
        text: "Project A.R.P. was supposed to isolate traumatic memories using electromagnetic resonance. We thought we were building a cure for human grief. Instead, we built a gateway. The entities are not invaders — they are materialized trauma given physical hunger...",
      },
      2: {
        title: "Log #02: Nurse Evelyn - The Children's Pavilion",
        text: "They don't have eyes or teeth, yet they know when you are looking at them. If you stare into the Silent Lurker's eyes, it freezes in place like stone. But the moment you look away, it moves with terrifying speed. Never break eye contact until you reach safety...",
      },
      3: {
        title: "Log #03: Chief Tech Miller - Pitch Darkness",
        text: "The main breaker blew three hours ago. In complete dark, human sanity degrades 400% faster. If your lantern battery dies, use your lighter or find supply crates. The shadow entities grow faster and more aggressive in unlit hallways.",
      },
      4: {
        title: "Log #04: Security Director Hayes - Whispering Dirt",
        text: "We buried the lower research notes in dirt tunnels, but the soil itself has absorbed the resonance. You can hear them whispering names of people who died ten years ago. Keep your motion scanner on your hotbar to track stalkers before they ambush.",
      },
      5: {
        title: "Log #05: Furnace Crew Log - Scorched Regret",
        text: "We tried burning the containment specimens in Floor 5's incinerator. It only enraged them. Now the halls echo with rhythmic hollow metal thuds. Use Sacred Incense or Silver Crosses when cornered — the holy aura forces them to retreat.",
      },
      6: {
        title: "Log #06: Dr. Vance - The Erased Files",
        text: "My daughter Eleanor was Subject 001. I tried to erase her terminal illness from her memory bank. That was my sin. The Apex Nightmare at Floor 20 was born from my refusal to let her go...",
      },
    };

    return notes[floorNumber] || {
      title: `Subterranean Research Archive - Sector ${floorNumber}`,
      text: `Floor ${floorNumber} Technical Report: Anomalous resonance density is reaching critical levels. Continue descending to locate the central core elevator terminal. Collect Memory Echoes to preserve your mental clarity.`,
    };
  }

  private static getMemoryEchoForFloor(floorNumber: number): { title: string; text: string } {
    const echoes: Record<number, { title: string; text: string }> = {
      1: {
        title: "Eleanor's Locket Recording",
        text: "'Father, if you are reading this... please don't come looking for me in the dark. The doctor said memory is like glass — when it breaks, trying to hold the sharp pieces only cuts your hands.'\n\n[MEMORIAM BONUS: +20 SANITY & MEMORY CLARITY UNLOCKED]",
      },
      2: {
        title: "Audio Tape #88: The First Failure",
        text: "'We thought we could remove guilt without removing love. But guilt and love are bound to the same roots. Without grief, a human heart becomes hollow... and something else moves in to fill the empty space.'",
      },
      3: {
        title: "Psychiatrist Journal Fragment",
        text: "'The patients aren't hallucinating the shadow figures. The shadow figures are hallucinating us. They think we are ghosts intruding upon their world.'",
      },
      4: {
        title: "Faded Photograph with Inscription",
        text: "A faded photo of Dr. Vance holding a young girl's hand in a sunny garden. On the back, written in black ink: 'Forgive yourself before the dark forgives you.'",
      },
    };

    return echoes[floorNumber] || {
      title: `Resonance Echo Fragment #${floorNumber}`,
      text: `"Memory is the only light that survives absolute darkness. Reclaim your lost clarity to overcome the horrors below."\n\n[CLARITY RESTORED: SANITY & LANTERN CHARGE BOOSTED]`,
    };
  }

  private static generateMonstersForFloor(
    floorNumber: number,
    freeSpots: { x: number; z: number }[],
    grid: GridTile[][],
    size: number,
    startX: number,
    startZ: number,
    customConfig?: CustomGameConfig,
    mpConfig?: MultiplayerConfig
  ): MonsterEntity[] {
    const monsters: MonsterEntity[] = [];
    const isMultiplayer = mpConfig && mpConfig.mode !== 'solo' && mpConfig.playerCount > 1;

    // Filter valid non-wall spots inside grid bounds and at least 8 tiles away from player start
    const validSpots: { x: number; z: number }[] = freeSpots.filter(
      (s) =>
        s.x >= 1 &&
        s.x < size - 1 &&
        s.z >= 1 &&
        s.z < size - 1 &&
        grid[s.z] &&
        grid[s.z][s.x] &&
        !grid[s.z][s.x].isWall &&
        Math.hypot(s.x - startX, s.z - startZ) >= 8.0
    );

    // Fallback: If validSpots is empty or low, scan the entire grid for non-wall tiles at least 6 tiles away
    if (validSpots.length < 4) {
      for (let r = 1; r < size - 1; r++) {
        for (let c = 1; c < size - 1; c++) {
          if (grid[r] && grid[r][c] && !grid[r][c].isWall) {
            const dist = Math.hypot(c - startX, r - startZ);
            if (dist >= 6.0) {
              validSpots.push({ x: c, z: r });
            }
          }
        }
      }
    }

    // Table of unique floor stalkers
    const floorStalkersList: Array<{ type: MonsterEntity['type']; name: string; speed: number }> = [
      { type: 'SILENT_LURKER', name: 'Floor 1: The Hollow Stalker', speed: 1.1 },
      { type: 'OCULUS_CHASER', name: 'Floor 2: The Eye-Gouger Revenant', speed: 1.2 },
      { type: 'INK_SLUDGE', name: 'Floor 3: Abyssal Sludge Leviathan', speed: 1.15 },
      { type: 'BLIND_STALKER', name: 'Floor 4: Obsidian Spiked Gargoyle', speed: 1.15 },
      { type: 'SIGHTLESS_SCREAMER', name: 'Floor 5: Screaming Void Phantom', speed: 1.2 },
      { type: 'SHADE_OF_DARKNESS', name: 'Floor 6: Singularity Anomaly', speed: 1.15 },
      { type: 'PULSE_BANSHEE', name: 'Floor 7: EMP Cyber Banshee', speed: 1.2 },
      { type: 'CRAWLING_WRAITH', name: 'Floor 8: Six-Legged Nightmare Crawler', speed: 1.25 },
      { type: 'MIRAGE_DOPPELGANGER', name: 'Floor 9: Shattered Mirror Doppelganger', speed: 1.1 },
      { type: 'PHANTOM_COLLECTOR', name: 'Floor 10: Cage-Lantern Warden', speed: 1.2 },
      { type: 'HOLLOW_WARDEN', name: 'Floor 11: Infernal Furnace Executioner', speed: 1.22 },
      { type: 'WEEPING_EXECUTIONER', name: 'Floor 12: Weeping Porcelain Reaper', speed: 1.25 },
      { type: 'BLOOD_SIREN', name: 'Floor 13: Razor-Horned Blood Siren', speed: 1.25 },
      { type: 'VOID_CRAWLER', name: 'Floor 14: Eldritch Void Centipede', speed: 1.28 },
      { type: 'OBSCURED_PHANTOM', name: 'Floor 15: Eclipse Shadow Spectre', speed: 1.28 },
      { type: 'TORMENTED_MAIDEN', name: 'Floor 16: Chain-Bound Tormented Wraith', speed: 1.3 },
      { type: 'SOUL_REAPER', name: 'Floor 17: Frost-Scythe Soul Archon', speed: 1.3 },
      { type: 'SHADOW_MIRROR', name: 'Floor 18: Obsidian Mirror Shadow', speed: 1.32 },
      { type: 'ABYSSAL_STALKER', name: 'Floor 19: Bioluminescent Abyssal Horror', speed: 1.32 },
      { type: 'DREAD_LURKER', name: 'Floor 20: Dread Horned Incubus', speed: 1.35 },
      { type: 'NIGHTMARE_BANSHEE', name: 'Floor 21: Hellfire Ember Demon', speed: 1.35 },
      { type: 'APEX_NIGHTMARE', name: 'Floor 22: The Apex Eldritch Overseer', speed: 1.45 },
      { type: 'FROST_SPECIMEN', name: 'Floor 23: Cryogenic Specimen-8X', speed: 1.40 },
      { type: 'ROT_SHADOW', name: 'Floor 24: The Overgrown Choker', speed: 1.40 },
      { type: 'PHANTASM_BELL', name: 'Floor 25: Ethereal Bell Cathedral Wraith', speed: 1.45 },
      { type: 'LAVA_GOLIATH', name: 'Floor 26: Thermal Core Fire Giant', speed: 1.45 },
      { type: 'CLOCKWORK_WATCHER', name: 'Floor 27: Ticking Brass Automaton', speed: 1.45 },
      { type: 'APEX_NIGHTMARE', name: 'Floor 28: Infinite Delusion Apex', speed: 1.55 },
    ];

    if (customConfig && customConfig.enabled) {
      // CUSTOM SANDBOX MODE: Spawn 'stalkerCount' stalkers (1 to 25)
      const count = Math.max(1, Math.min(25, customConfig.stalkerCount));

      for (let i = 0; i < count; i++) {
        const spotIdx = (i * 3 + 1) % validSpots.length;
        const spot = validSpots[spotIdx] || { x: startX + 5, z: startZ + 5 };
        const template = floorStalkersList[i % floorStalkersList.length];
        const speedMult = customConfig.stalkerSpeedMultiplier || 1.0;

        monsters.push({
          id: `custom_monster_${i}`,
          type: template.type,
          name: `Stalker #${i + 1} (${template.name.replace(/Floor \d+: /, '')})`,
          x: spot.x,
          z: spot.z,
          y: 0,
          speed: Math.max(0.8, template.speed * speedMult),
          active: true,
          opacity: 0.9,
          distanceToPlayer: 99,
          state: 'stalking',
          jumpscareProgress: 0,
        });
      }
    } else {
      // STANDARD MODE: 1 Stalker in Solo, OR 2 Stalkers in Multiplayer
      const stalkerCountToSpawn = isMultiplayer ? 2 : 1;

      for (let i = 0; i < stalkerCountToSpawn; i++) {
        const spotIdx = Math.floor(validSpots.length * (0.4 + i * 0.4)) % validSpots.length;
        const spot = validSpots[spotIdx] || { x: startX + 6, z: startZ + 6 };
        const stalkerIdx = (floorNumber - 1 + i * 5) % floorStalkersList.length;
        const stalkerInfo = floorStalkersList[stalkerIdx];

        monsters.push({
          id: `monster_f${floorNumber}_stalker_${i}`,
          type: stalkerInfo.type,
          name: i === 0 ? stalkerInfo.name : `Secondary Stalker: ${stalkerInfo.name}`,
          x: spot.x,
          z: spot.z,
          y: 0,
          speed: stalkerInfo.speed,
          active: true,
          opacity: 0.9,
          distanceToPlayer: 99,
          state: 'stalking',
          jumpscareProgress: 0,
        });
      }
    }

    return monsters;
  }
}

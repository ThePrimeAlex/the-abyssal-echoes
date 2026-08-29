/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback, useEffect } from 'react';
import { ThreeCanvas } from './game/ThreeCanvas';
import { FloorGenerator, GeneratedFloor } from './game/FloorGenerator';
import { CustomGameConfig, Difficulty, InventoryItem, MonsterEntity, MultiplayerConfig, PlayerStats, Quest, InteractiveObject, UpgradesState } from './types';
import { HUD } from './components/HUD';
import { JumpscareOverlay } from './components/JumpscareOverlay';
import { InventoryModal } from './components/InventoryModal';
import { MainMenu } from './components/MainMenu';
import { PauseMenu } from './components/PauseMenu';
import { VictoryModal } from './components/VictoryModal';
import { NoteModal } from './components/NoteModal';
import { BestiaryModal } from './components/BestiaryModal';
import { SpeedrunMode } from './components/SpeedrunMode';
import { MultiplayerModal } from './components/MultiplayerModal';
import { ItemIndexModal } from './components/ItemIndexModal';
import { JumpscareIndexModal } from './components/JumpscareIndexModal';
import { UpdateLogModal } from './components/UpdateLogModal';
import { SettingsModal } from './components/SettingsModal';
import { QuestPuzzleModal } from './components/QuestPuzzleModal';
import { MemoryJournalModal, LoreEntry } from './components/MemoryJournalModal';
import { ElevatorRideOverlay } from './components/ElevatorRideOverlay';
import { EntityDanceFloorModal } from './components/EntityDanceFloorModal';
import { ShopModal } from './components/ShopModal';
import { horrorAudio } from './audio/HorrorAudioEngine';
import { Footprints } from 'lucide-react';

export default function App() {
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'paused' | 'inventory' | 'jumpscare' | 'victory' | 'speedrun'>('menu');
  const [showBestiary, setShowBestiary] = useState<boolean>(false);
  const [isJournalOpen, setIsJournalOpen] = useState<boolean>(false);
  const [unlockedEntries, setUnlockedEntries] = useState<LoreEntry[]>([]);
  const [currentFloorNumber, setCurrentFloorNumber] = useState<number>(1);
  const [maxFloorUnlocked, setMaxFloorUnlocked] = useState<number>(1);
  const [difficulty, setDifficulty] = useState<Difficulty>('Normal');
  const [mouseSensitivity, setMouseSensitivity] = useState<number>(1.0);
  const [hudPopupsEnabled, setHudPopupsEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('hud_popups_enabled');
    return saved !== null ? saved === 'true' : true;
  });

  const handleToggleHUDPopups = (val: boolean) => {
    setHudPopupsEnabled(val);
    localStorage.setItem('hud_popups_enabled', val.toString());
  };

  // Survival Timer & Elevator Lock State
  const [survivalTimeRemaining, setSurvivalTimeRemaining] = useState<number>(60);
  const [elevatorUnlocked, setElevatorUnlocked] = useState<boolean>(false);
  const [isElevatorRiding, setIsElevatorRiding] = useState<boolean>(false);

  // Salvage Coins Economy & Permanent Upgrades
  const [coins, setCoins] = useState<number>(() => {
    const saved = localStorage.getItem('horror_game_coins');
    return saved ? parseInt(saved, 10) : 50;
  });

  const [upgrades, setUpgrades] = useState<UpgradesState>(() => {
    const saved = localStorage.getItem('horror_game_upgrades');
    if (saved) {
      try { return JSON.parse(saved); } catch { /* ignore */ }
    }
    return {
      speedBoostLevel: 0,
      batteryLevel: 0,
      sanityShieldLevel: 0,
      stalkerRadarLevel: 0,
      coinMagnetLevel: 0,
      reviveArmorLevel: 0,
      uvOverdriveLevel: 0,
    };
  });

  // Multiplayer Config & Modal
  const [multiplayerConfig, setMultiplayerConfig] = useState<MultiplayerConfig | null>(null);
  const [isMultiplayerModalOpen, setIsMultiplayerModalOpen] = useState<boolean>(false);

  // Lobby Index, Dance Floor, Shop & Settings Modals
  const [isItemIndexModalOpen, setIsItemIndexModalOpen] = useState<boolean>(false);
  const [isJumpscareIndexModalOpen, setIsJumpscareIndexModalOpen] = useState<boolean>(false);
  const [isUpdateLogModalOpen, setIsUpdateLogModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isDanceFloorOpen, setIsDanceFloorOpen] = useState<boolean>(false);
  const [isShopOpen, setIsShopOpen] = useState<boolean>(false);

  // Staircase / Floor Transition overlay state
  const [isFloorTransitioning, setIsFloorTransitioning] = useState<boolean>(false);

  // Active Lore Note Modal state
  const [activeNote, setActiveNote] = useState<{ title: string; text: string } | null>(null);

  // Active Quest Terminal Puzzle state
  const [activePuzzle, setActivePuzzle] = useState<{
    quest: Quest | null;
    interactiveObject: InteractiveObject | null;
  } | null>(null);

  // Floor Data
  const [floor, setFloor] = useState<GeneratedFloor | null>(null);

  // Player Stats
  const [player, setPlayer] = useState<PlayerStats>({
    health: 100,
    sanity: 100,
    stress: 0,
    stamina: 100,
    flashlightOn: true,
    flashlightBattery: 100,
    lighterLit: false,
    lighterFuel: 100,
    inDarkness: false,
    isCrouching: false,
    isMoving: false,
    isSprinting: false,
    repelAuraActive: false,
    repelTimeRemaining: 0,
    x: 2,
    y: 0,
    z: 2,
    rotationY: Math.PI,
  });

  // Default starting inventory helper
  const getDefaultInventory = (): InventoryItem[] => [
    {
      id: 'init_flashlight',
      type: 'flashlight',
      name: 'Heavy Duty Flashlight',
      description: 'Illuminates dark corridors. Uses battery power. Press [F] to toggle.',
      icon: 'flashlight',
      quantity: 1,
      maxQuantity: 1,
      durability: 100,
    },
    {
      id: 'init_battery',
      type: 'battery',
      name: 'Lithium Battery Pack',
      description: 'Restores +50% Flashlight battery power.',
      icon: 'battery',
      quantity: 2,
      maxQuantity: 5,
    },
    {
      id: 'init_pills',
      type: 'sanity_pills',
      name: 'Calmative Sanity Pills',
      description: 'Instantly restores +40 Sanity and lowers stress glitching.',
      icon: 'pills',
      quantity: 2,
      maxQuantity: 4,
    },
    {
      id: 'init_tracker',
      type: 'motion_tracker',
      name: 'Radio Motion Scanner',
      description: 'Detects silent shadow entities in a 15m radius.',
      icon: 'radio',
      quantity: 1,
      maxQuantity: 1,
    },
    {
      id: 'init_cross',
      type: 'sacred_cross',
      name: 'Sacred Silver Cross',
      description: 'Use to invoke a 6-second holy aura that repels nearby shadow stalkers.',
      icon: 'sacred_cross',
      quantity: 1,
      maxQuantity: 3,
    },
  ];

  // Inventory Initial Load
  const [inventory, setInventory] = useState<InventoryItem[]>(getDefaultInventory());

  // Dedicated Active Equipment Loadout Slots
  const [equippedLight, setEquippedLight] = useState<InventoryItem | null>(inventory[0] || null);
  const [equippedTool, setEquippedTool] = useState<InventoryItem | null>(inventory.find((i) => i.type === 'motion_tracker') || null);
  const [equippedWard, setEquippedWard] = useState<InventoryItem | null>(inventory.find((i) => i.type === 'sacred_cross') || null);
  const [equippedItem, setEquippedItem] = useState<InventoryItem | null>(inventory[0] || null);
  const [killedByMonster, setKilledByMonster] = useState<MonsterEntity | null>(null);
  const [lastSanityBeforeDeath, setLastSanityBeforeDeath] = useState<number>(100);

  // Load / Generate Floor
  const loadFloor = useCallback((floorNum: number, cfgOverride?: CustomGameConfig, mpOverride?: MultiplayerConfig) => {
    setIsFloorTransitioning(true);
    horrorAudio.playElevatorArrive();

    const activeMp = mpOverride !== undefined ? mpOverride : (multiplayerConfig || undefined);
    const generated = FloorGenerator.generateFloor(floorNum, cfgOverride, activeMp);
    setFloor(generated);
    setCurrentFloorNumber(floorNum);
    setKilledByMonster(null); // Clear death monster
    setActiveNote(null);
    setShowBestiary(false);

    // Calculate survival timer length based on chosen difficulty
    let targetSeconds = 60; // Normal: 1 min
    if (difficulty === 'Nightmare') targetSeconds = 120; // Nightmare: 2 mins
    else if (difficulty === 'Abyssal') targetSeconds = 240; // Abyssal: 4 mins

    setSurvivalTimeRemaining(targetSeconds);
    setElevatorUnlocked(true);
    setIsElevatorRiding(false);

    // Fully reset player stats and position
    setPlayer({
      health: 100,
      sanity: 100,
      stress: 0,
      stamina: 100,
      flashlightOn: true,
      flashlightBattery: 100,
      lighterLit: false,
      lighterFuel: 100,
      inDarkness: false,
      isCrouching: false,
      isMoving: false,
      isSprinting: false,
      repelAuraActive: false,
      repelTimeRemaining: 0,
      x: generated.startX * 2 + 1.0,
      y: 0,
      z: generated.startZ * 2 + 1.0,
      rotationY: Math.PI,
    });

    setTimeout(() => {
      setIsFloorTransitioning(false);
    }, 1200);
  }, [difficulty, multiplayerConfig]);

  // Start Game
  const handleStartGame = (floorNum: number, chosenDiff: Difficulty) => {
    setDifficulty(chosenDiff);
    if (floorNum === 1) {
      const freshInv = getDefaultInventory();
      setInventory(freshInv);
      setEquippedItem(freshInv[0]);
    }
    loadFloor(floorNum);
    setGameState('playing');
    horrorAudio.init();
    horrorAudio.startHeartbeat(() => player.stress + 50);
  };

  // Survival Countdown Timer & Coins Earning Interval
  useEffect(() => {
    if (gameState !== 'playing' || survivalTimeRemaining <= 0 || elevatorUnlocked) return;

    const interval = setInterval(() => {
      setSurvivalTimeRemaining((prev) => {
        if (prev <= 1) {
          // Timer expired! Unlock Elevator & Award Survival Coins!
          setElevatorUnlocked(true);
          horrorAudio.playQuestComplete();
          horrorAudio.playElevatorArrive();

          setCoins((c) => {
            const next = c + 50;
            localStorage.setItem('horror_game_coins', next.toString());
            return next;
          });

          return 0;
        }

        // Award 1 coin every 3 seconds survived
        if (prev % 3 === 0) {
          setCoins((c) => {
            const next = c + 1;
            localStorage.setItem('horror_game_coins', next.toString());
            return next;
          });
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState, survivalTimeRemaining, elevatorUnlocked]);

  // Keyboard listener for Inventory (Tab), Bestiary (B), Journal (J) & Pause (Esc)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'b' || e.key === 'B') {
        if (gameState === 'playing' || gameState === 'inventory' || gameState === 'paused') {
          setShowBestiary((prev) => !prev);
        }
        return;
      }

      if (e.key === 'j' || e.key === 'J') {
        if (gameState === 'playing' || gameState === 'inventory' || gameState === 'paused') {
          setIsJournalOpen((prev) => !prev);
        }
        return;
      }

      if (gameState === 'playing' && !showBestiary && !isJournalOpen) {
        if (e.key === 'Tab') {
          e.preventDefault();
          if (activeNote) {
            setActiveNote(null);
          } else {
            setGameState('inventory');
          }
        } else if (e.key === 'Escape') {
          if (activeNote) {
            setActiveNote(null);
          } else {
            setGameState('paused');
          }
        }
      } else if (gameState === 'inventory' && (e.key === 'Tab' || e.key === 'Escape')) {
        setGameState('playing');
      } else if (gameState === 'paused' && e.key === 'Escape') {
        setGameState('playing');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, activeNote, showBestiary, isJournalOpen]);

  // Handle Jumpscare & Death
  const handleTriggerJumpscare = useCallback((monster: MonsterEntity) => {
    setKilledByMonster(monster);
    setGameState('jumpscare');
    setPlayer((p) => {
      setLastSanityBeforeDeath(p.sanity);
      return { ...p, sanity: 0 };
    });
  }, []);

  // Handle Object Interactions (Quests, Elevator, Loot Crate, Lore Notes)
  const handleInteractObject = useCallback((objectId: string) => {
    if (!floor) return;

    setFloor((prevFloor) => {
      if (!prevFloor) return prevFloor;

      const objToInteract = prevFloor.interactiveObjects.find((o) => o.id === objectId);
      if (!objToInteract || objToInteract.interacted) return prevFloor;

      // 1. NOTE / MEMORY ECHO OBJECT
      if (objToInteract.type === 'note' && objToInteract.noteText) {
        horrorAudio.playNoteOpen();
        const noteTitle = objToInteract.noteTitle || 'Journal Entry';
        const noteText = objToInteract.noteText;

        setActiveNote({
          title: noteTitle,
          text: noteText,
        });

        const isEcho = noteTitle.includes('[MEMORY ECHO]') || objToInteract.label.includes('Memory Echo');

        // Record to Memory Journal
        setUnlockedEntries((prev) => {
          const entryId = `entry_${currentFloorNumber}_${objectId}`;
          if (prev.some((e) => e.id === entryId || e.title === noteTitle)) return prev;
          return [
            ...prev,
            {
              id: entryId,
              floorNumber: currentFloorNumber,
              title: noteTitle,
              text: noteText,
              type: isEcho ? 'echo' : 'log',
            },
          ];
        });

        // Memory Echo Sanctuary Bonus: Restores Sanity & Battery
        if (isEcho) {
          horrorAudio.playItemInteract();
          setPlayer((p) => ({
            ...p,
            sanity: Math.min(100, p.sanity + 25),
            flashlightBattery: Math.min(100, p.flashlightBattery + 20),
            stress: Math.max(0, p.stress - 20),
          }));
        }
      }

      // 2. ELEVATOR INTERACTION
      if (objToInteract.type === 'elevator') {
        horrorAudio.playElevatorArrive();
        setIsElevatorRiding(true);
      }

      // 3. QUEST / TERMINAL PUZZLE OBJECT INTERACTION
      if (
        objToInteract.questId ||
        objToInteract.type === 'fuse_box' ||
        objToInteract.type === 'steam_valve' ||
        objToInteract.type === 'altar' ||
        objToInteract.type === 'decode_radio' ||
        objToInteract.type === 'fix_generator' ||
        objToInteract.type === 'terminal_substation'
      ) {
        const quest = prevFloor.data.quests.find((q) => q.id === objToInteract.questId) || null;
        setActivePuzzle({ quest, interactiveObject: objToInteract });
        return prevFloor;
      }

      // 4. LOOT CRATE & WEAPON CHEST INTERACTION
      if ((objToInteract.type === 'loot_crate' || objToInteract.type === 'weapon_chest') && objToInteract.itemGiven) {
        const itemType = objToInteract.itemGiven;
        const existing = inventory.find((i) => i.type === itemType);

        if (!existing && inventory.length >= 8) {
          horrorAudio.playGlassCrack();
          setActiveNote({
            title: '🎒 INVENTORY FULL (8/8 SLOTS)!',
            text: 'Your backpack is full! Open Backpack [TAB] to discard or consume an item before picking up new loot.',
          });
          return prevFloor;
        }

        horrorAudio.playItemInteract();

        setInventory((inv) => {
          if (existing) {
            return inv.map((i) => (i.type === itemType ? { ...i, quantity: i.quantity + 1 } : i));
          } else {
            return [
              ...inv,
              {
                id: `loot_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
                type: itemType,
                name: itemType.replace('_', ' ').toUpperCase(),
                description: objToInteract.type === 'weapon_chest' ? 'Rare combat artifact found in a secret sanctuary armory.' : 'Discovered in a supply crate.',
                icon: itemType,
                quantity: 1,
                maxQuantity: 5,
              },
            ];
          }
        });

        if (objToInteract.type === 'weapon_chest') {
          setPlayer((p) => ({ ...p, health: Math.min(100, p.health + 25), sanity: Math.min(100, p.sanity + 25) }));
        }
      }

      // 5. INTERACTIVE 3D DOORS
      if (objToInteract.type === 'door') {
        if (objToInteract.isLocked) {
          const hasKeycard = inventory.some((i) => i.type === 'keycard' || i.type === 'lockpick');
          if (hasKeycard) {
            horrorAudio.playQuestComplete();
            horrorAudio.playCreakyDoor();
            setActiveNote({
              title: '🔓 SECURITY DOOR UNLOCKED!',
              text: 'You used your Keycard / Lockpick set to unlatch the heavy security door lock mechanism!',
            });
          } else {
            horrorAudio.playGlassCrack();
            setActiveNote({
              title: '🔒 LOCKED HEAVY DOOR!',
              text: 'This heavy reinforced door is locked tight. Search supply crates on this floor for a Master Keycard or Lockpick set to open it!',
            });
            return prevFloor;
          }
        } else {
          horrorAudio.playCreakyDoor();
        }

        // Toggle Door Open/Close
        const nextOpen = !objToInteract.isOpen;
        return {
          ...prevFloor,
          interactiveObjects: prevFloor.interactiveObjects.map((o) =>
            o.id === objectId ? { ...o, isOpen: nextOpen, isLocked: false } : o
          ),
        };
      }

      // 6. HIDING LOCKER
      if (objToInteract.type === 'locker') {
        horrorAudio.playCreakyDoor();
        const nextOpen = !objToInteract.isOpen;
        if (nextOpen) {
          setActiveNote({
            title: '🗄️ LOCKER HIDING SANCTUARY',
            text: 'You stepped inside the metal storage locker. Your noise and visibility are reduced to near-zero, hiding you from patrolling stalkers!',
          });
        }
        return {
          ...prevFloor,
          interactiveObjects: prevFloor.interactiveObjects.map((o) =>
            o.id === objectId ? { ...o, isOpen: nextOpen } : o
          ),
        };
      }

      // 7. COMBINATION FLOOR SAFE
      if (objToInteract.type === 'safe' && !objToInteract.interacted) {
        horrorAudio.playItemInteract();
        const safeCode = objToInteract.safeCode || '742';
        setActiveNote({
          title: '🔐 REINFORCED COMBINATION SAFE',
          text: `Safe combination unlocked! [CODE: ${safeCode}]. Found 1x Adrenaline Syringe + 1x Battery Charger inside!`,
        });
        setPlayer((p) => ({
          ...p,
          sanity: Math.min(100, p.sanity + 25),
          flashlightBattery: Math.min(100, p.flashlightBattery + 40),
        }));
      }

      // 8. CORE RELIC PICKUP OBJECT
      if (objToInteract.type === 'core_relic') {
        horrorAudio.playQuestComplete();
        horrorAudio.playItemInteract();
        setCoins((c) => {
          const next = c + 75;
          localStorage.setItem('horror_game_coins', next.toString());
          return next;
        });

        // Count remaining uncollected relics on this floor
        const remainingRelics = prevFloor.interactiveObjects.filter(
          (o) => o.type === 'core_relic' && !o.interacted && o.id !== objectId
        ).length;

        if (remainingRelics === 0) {
          setElevatorUnlocked(true);
          horrorAudio.playElevatorArrive();
          setActiveNote({
            title: '💎 ALL 3 CORE RELICS EXTRACTED!',
            text: 'Power has been fully restored to the Extraction Elevator! Proceed to the Elevator Gate to descend to the next floor!',
          });
        } else {
          setActiveNote({
            title: `💎 AETHERIAL CORE RELIC EXTRACTED!`,
            text: `Relic collected! [${3 - remainingRelics}/3 Core Relics secured]. Extract ${remainingRelics} more relic(s) on this floor to empower the Extraction Elevator! (+75 Aether Credits)`,
          });
        }
      }

      // 9. SECRET LEVER / ENVIRONMENTAL CLUE MECHANISM
      if (objToInteract.type === 'secret_lever') {
        horrorAudio.playItemInteract();
        horrorAudio.playElevatorArrive();

        // Restore Sanity & Battery on solving secret puzzle mechanism
        setPlayer((p) => ({
          ...p,
          sanity: Math.min(100, p.sanity + 30),
          flashlightBattery: Math.min(100, p.flashlightBattery + 30),
          stress: Math.max(0, p.stress - 25),
        }));

        setActiveNote({
          title: '🔓 SECRET SANCTUARY UNSEALED!',
          text: 'You have triggered the environmental mechanism! The secret illusion wall on this floor has dissolved, revealing a hidden sanctuary vault.',
        });
      }

      // 9. SANITY ALTAR RITUAL
      if (objToInteract.type === 'sanity_altar') {
        horrorAudio.playQuestComplete();
        setPlayer((p) => ({
          ...p,
          sanity: 100,
          health: Math.min(100, p.health + 40),
          flashlightBattery: 100,
          stress: 0,
          repelAuraActive: true,
          repelTimeRemaining: 15,
        }));

        setActiveNote({
          title: '✨ SANCTUARY PURIFICATION ALTAR',
          text: 'You bathed in the sacred cyan fountain! Your sanity and flashlight battery have been fully restored to 100%, and a holy 15-second Repel Aura now shields you from shadow stalkers.',
        });
      }

      // 10. SECRET ILLUSION WALL (prevent direct opening, show guide)
      if (objToInteract.type === 'secret_wall') {
        horrorAudio.playGlassCrack();
        setActiveNote({
          title: '🔍 GLOWING ILLUSION WALL',
          text: 'This wall is reinforced with ancient subterranean magic. It is bound to a glowing stone lever, loose brick, or crystal orb trigger hidden somewhere in the corridors of this floor. Track down the lever and pull it to dissolve this barrier and unseal the hidden sanctuary!',
        });
        return prevFloor;
      }

      // Mark object as interacted and unseal linked secret wall if lever
      const linkedId = objToInteract.linkedSecretId;
      const updatedObjects = prevFloor.interactiveObjects.map((o) => {
        if (o.id === objectId) return { ...o, interacted: true };
        if (linkedId && o.id === linkedId) return { ...o, interacted: true };
        return o;
      });

      const updatedQuests = prevFloor.data.quests.map((q) => {
        if (q.id === objToInteract.questId) {
          return { ...q, completed: true, progress: q.targetProgress };
        }
        return q;
      });

      return {
        ...prevFloor,
        interactiveObjects: updatedObjects,
        data: {
          ...prevFloor.data,
          quests: updatedQuests,
        },
      };
    });
  }, [floor, currentFloorNumber, inventory, loadFloor]);

  // Solve Quest Puzzle Handler
  const handleSolvePuzzle = useCallback((questId?: string, objectId?: string) => {
    if (!floor) return;

    setFloor((prevFloor) => {
      if (!prevFloor) return prevFloor;

      const updatedObjects = prevFloor.interactiveObjects.map((o) =>
        o.id === objectId || (questId && o.questId === questId) ? { ...o, interacted: true } : o
      );

      const updatedQuests = prevFloor.data.quests.map((q) => {
        if (q.id === questId || (objectId && prevFloor.interactiveObjects.find((o) => o.id === objectId)?.questId === q.id)) {
          return { ...q, completed: true, progress: q.targetProgress };
        }
        return q;
      });

      return {
        ...prevFloor,
        interactiveObjects: updatedObjects,
        data: {
          ...prevFloor.data,
          quests: updatedQuests,
        },
      };
    });

    horrorAudio.playQuestComplete();
    setActivePuzzle(null);
  }, [floor]);

  // Item Usage & Consumption Logic
  const handleUseItem = (item: InventoryItem) => {
    if (item.type === 'shotgun') {
      horrorAudio.playShotgunBlast();
      // Freeze all monsters on the floor for 10 seconds (shotgun stun)
      setFloor((prev) => {
        if (!prev) return prev;
        const frozenMonsters = prev.monsters.map((m) => ({
          ...m,
          state: 'stunned' as const,
        }));
        return { ...prev, monsters: frozenMonsters };
      });
      setInventory((inv) =>
        inv
          .map((i) => (i.id === item.id ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0)
      );
    } else if (item.type === 'cyber_deck') {
      horrorAudio.playGlassShatter();
      // Auto-solve closest uncompleted quest/terminal on floor
      if (floor) {
        const activeQuest = floor.data.quests.find((q) => !q.completed);
        const activeObj = floor.interactiveObjects.find((o) => !o.interacted && (o.type === 'fuse_box' || o.type === 'steam_valve' || o.type === 'altar' || o.type === 'quest_target'));
        if (activeQuest || activeObj) {
          handleSolvePuzzle(activeQuest?.id, activeObj?.id);
        }
      }
      setInventory((inv) =>
        inv
          .map((i) => (i.id === item.id ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0)
      );
    } else if (item.type === 'sanity_pills') {
      horrorAudio.playItemInteract();
      setPlayer((p) => ({
        ...p,
        sanity: Math.min(100, p.sanity + 40),
        stress: Math.max(0, p.stress - 30),
        stamina: Math.min(100, p.stamina + 40),
      }));
      setInventory((inv) =>
        inv
          .map((i) => (i.id === item.id ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0)
      );
    } else if (item.type === 'adrenaline_shot') {
      horrorAudio.playItemInteract();
      setPlayer((p) => ({
        ...p,
        health: Math.min(100, p.health + 30),
        stamina: 100,
        stress: 0,
      }));
      setInventory((inv) =>
        inv
          .map((i) => (i.id === item.id ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0)
      );
    } else if (item.type === 'battery') {
      horrorAudio.playItemInteract();
      setPlayer((p) => ({
        ...p,
        flashlightBattery: Math.min(100, p.flashlightBattery + 50),
      }));
      setInventory((inv) =>
        inv
          .map((i) => (i.id === item.id ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0)
      );
    } else if (item.type === 'sacred_cross' || item.type === 'incense' || item.type === 'flare_gun') {
      horrorAudio.playAuraWard();
      setPlayer((p) => ({
        ...p,
        repelAuraActive: true,
        repelTimeRemaining: 10.0,
        sanity: Math.min(100, p.sanity + 25),
      }));
      setInventory((inv) =>
        inv
          .map((i) => (i.id === item.id ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0)
      );
    } else if (item.type === 'emp_grenade' || item.type === 'electro_taser') {
      horrorAudio.playGlassCrack();
      setFloor((prev) => {
        if (!prev) return prev;
        const stunned = prev.monsters.map((m) => ({
          ...m,
          state: 'stunned' as const,
        }));
        return { ...prev, monsters: stunned };
      });
      setInventory((inv) =>
        inv
          .map((i) => (i.id === item.id ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0)
      );
    }
  };

  const handleEquipItem = (item: InventoryItem) => {
    horrorAudio.playFlashlightClick();
    const lightTypes = ['flashlight', 'uv_flashlight', 'lighter'];
    const toolTypes = ['motion_tracker', 'motion_radar', 'xray_goggles', 'thermal_visor', 'cyber_deck', 'shotgun', 'electro_taser'];
    const wardTypes = ['sacred_cross', 'incense', 'tactical_armor'];

    if (lightTypes.includes(item.type)) {
      setEquippedLight((prev) => (prev?.id === item.id ? null : item));
    } else if (toolTypes.includes(item.type)) {
      setEquippedTool((prev) => (prev?.id === item.id ? null : item));
    } else if (wardTypes.includes(item.type)) {
      setEquippedWard((prev) => (prev?.id === item.id ? null : item));
    } else {
      setEquippedItem(item);
    }
  };

  const handleDiscardItem = (item: InventoryItem) => {
    horrorAudio.playItemInteract();
    setInventory((inv) =>
      inv
        .map((i) => (i.id === item.id ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0)
    );
    if (equippedLight?.id === item.id) setEquippedLight(null);
    if (equippedTool?.id === item.id) setEquippedTool(null);
    if (equippedWard?.id === item.id) setEquippedWard(null);
    if (equippedItem?.id === item.id) setEquippedItem(null);
  };

  const handleEquipSlot = (slotIdx: number) => {
    if (inventory[slotIdx]) {
      const item = inventory[slotIdx];
      setEquippedItem(item);
      // Auto-use consumables on hotbar click if applicable
      if (item.type === 'sanity_pills' || item.type === 'battery' || item.type === 'sacred_cross' || item.type === 'incense' || item.type === 'xray_goggles') {
        handleUseItem(item);
      }
    }
  };

  const handleToggleFlashlight = () => {
    if (player.flashlightBattery <= 0) return;
    horrorAudio.playFlashlightClick();
    setPlayer((p) => ({ ...p, flashlightOn: !p.flashlightOn }));
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#050505] text-[#d2c8b0] font-serif select-none">
      {/* 3D WebGL Canvas */}
      {floor && (
        <ThreeCanvas
          floor={floor}
          player={player}
          inventory={inventory}
          equippedItem={equippedItem}
          difficulty={difficulty}
          multiplayerConfig={multiplayerConfig}
          onUpdatePlayer={setPlayer}
          onTriggerJumpscare={handleTriggerJumpscare}
          onInteractObject={handleInteractObject}
          onUpdateMonsters={(monsters) =>
            setFloor((prev) => (prev ? { ...prev, monsters } : prev))
          }
          mouseSensitivity={mouseSensitivity}
          gameActive={gameState === 'playing' && !isJournalOpen}
          hudPopupsEnabled={difficulty === 'Normal' ? false : hudPopupsEnabled}
        />
      )}

      {/* First Person HUD Overlay */}
      {gameState === 'playing' && floor && (
        <HUD
          player={player}
          floorNumber={currentFloorNumber}
          floorName={floor.data.name}
          quests={floor.data.quests}
          inventory={inventory}
          equippedItem={equippedItem}
          survivalTimeRemaining={survivalTimeRemaining}
          elevatorUnlocked={elevatorUnlocked}
          coins={coins}
          unlockedRecordCount={unlockedEntries.length}
          onEquipSlot={handleEquipSlot}
          onOpenInventory={() => setGameState('inventory')}
          onToggleFlashlight={handleToggleFlashlight}
          onOpenBestiary={() => setShowBestiary(true)}
          onOpenMemoryJournal={() => setIsJournalOpen(true)}
          onOpenPauseMenu={() => setGameState('paused')}
          onReturnToMenu={() => setGameState('menu')}
          hudPopupsEnabled={difficulty === 'Normal' ? false : hudPopupsEnabled}
        />
      )}

      {/* ELEVATOR RIDE & UPGRADES SHOP OVERLAY */}
      {isElevatorRiding && (
        <ElevatorRideOverlay
          currentFloor={currentFloorNumber}
          targetFloor={Math.min(20, currentFloorNumber + 1)}
          coins={coins}
          inventory={inventory}
          onBuyItem={(itemType, cost) => {
            if (coins < cost) return;
            setCoins((c) => {
              const next = c - cost;
              localStorage.setItem('horror_game_coins', next.toString());
              return next;
            });
            setInventory((prev) => {
              const next = [...prev];
              const idx = next.findIndex((i) => i.type === itemType);
              if (idx !== -1) {
                if (next[idx].quantity < next[idx].maxQuantity) {
                  next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
                }
              } else {
                const names: Record<string, string> = {
                  sanity_pills: 'Calmative Sanity Pills',
                  battery: 'High-Capacity Lantern Battery',
                  sacred_cross: 'Sacred Silver Cross',
                  incense: 'Sacred Incense',
                  xray_goggles: 'X-Ray Thermal Goggles',
                  fuse: 'Generator Fuse',
                  wrench: 'Heavy Wrench',
                  tape: 'Radio Tape Cassette',
                  keycard: 'Master Keycard',
                };
                const descs: Record<string, string> = {
                  sanity_pills: 'Instantly restores +40 Sanity and lowers stress glitching.',
                  battery: 'Restores +100 Flashlight Power.',
                  sacred_cross: 'Use to invoke a 6-second holy aura that repels nearby shadow stalkers.',
                  incense: 'Purifies corrupt shadow altars.',
                  xray_goggles: 'See entities through solid walls.',
                  fuse: 'For restoring main circuit fuses.',
                  wrench: 'For sealing steam valves.',
                  tape: 'Audio cassette for decrypting.',
                  keycard: 'Master gate keycard bypass.',
                };
                const icons: Record<string, string> = {
                  sanity_pills: 'pills',
                  battery: 'battery',
                  sacred_cross: 'sacred_cross',
                  incense: 'incense',
                  xray_goggles: 'goggles',
                  fuse: 'fuse',
                  wrench: 'wrench',
                  tape: 'tape',
                  keycard: 'keycard',
                };
                next.push({
                  id: `purchased_${itemType}_${Date.now()}`,
                  type: itemType as any,
                  name: names[itemType] || itemType,
                  description: descs[itemType] || '',
                  icon: icons[itemType] || 'battery',
                  quantity: 1,
                  maxQuantity: itemType === 'sanity_pills' ? 4 : itemType === 'sacred_cross' ? 3 : 5,
                });
              }
              return next;
            });
            horrorAudio.playItemInteract();
          }}
          onExitElevator={() => {
            setIsElevatorRiding(false);
            if (currentFloorNumber >= 20) {
              setGameState('victory');
            } else {
              const nextFloor = currentFloorNumber + 1;
              setMaxFloorUnlocked((max) => Math.max(max, nextFloor));
              loadFloor(nextFloor);
            }
          }}
        />
      )}

      {/* Memory Journal Modal */}
      <MemoryJournalModal
        isOpen={isJournalOpen}
        unlockedEntries={unlockedEntries}
        currentFloor={currentFloorNumber}
        onClose={() => setIsJournalOpen(false)}
      />

      {/* Entity Info Log / Bestiary Modal */}
      <BestiaryModal
        isOpen={showBestiary}
        onClose={() => setShowBestiary(false)}
      />

      {/* Readable Lore Note Modal */}
      <NoteModal
        isOpen={!!activeNote}
        title={activeNote?.title || ''}
        text={activeNote?.text || ''}
        onClose={() => setActiveNote(null)}
      />

      {/* Speedrun Pursuit Mode */}
      {gameState === 'speedrun' && (
        <SpeedrunMode onReturnToMenu={() => setGameState('menu')} />
      )}

      {/* Staircase & Elevator Transition Overlay */}
      {isFloorTransitioning && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-6 text-center animate-fadeIn select-none">
          <div className="flex flex-col items-center gap-4 max-w-sm">
            <div className="w-16 h-16 rounded-full bg-amber-950/60 border border-amber-500/50 flex items-center justify-center text-amber-400 animate-bounce shadow-[0_0_30px_rgba(245,158,11,0.3)]">
              <Footprints className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-bold font-serif text-amber-400 tracking-wider uppercase">
                DESCENDING STAIRWELL / AIRLOCK
              </h3>
              <p className="text-xs font-mono text-[#d2c8b0]/60 mt-1">
                Entering Subterranean Sector {currentFloorNumber}... Stalkers present.
              </p>
            </div>
            <div className="w-48 h-1 bg-[#1a1510] rounded-full overflow-hidden border border-amber-900/40 mt-2">
              <div className="h-full bg-amber-500 animate-pulse w-full" />
            </div>
          </div>
        </div>
      )}

      {/* Main Menu Modal */}
      {gameState === 'menu' && (
        <MainMenu
          onStartGame={handleStartGame}
          onStartSpeedrun={() => setGameState('speedrun')}
          onOpenMultiplayer={() => setIsMultiplayerModalOpen(true)}
          onOpenBestiary={() => setShowBestiary(true)}
          onOpenItemIndex={() => setIsItemIndexModalOpen(true)}
          onOpenJumpscareIndex={() => setIsJumpscareIndexModalOpen(true)}
          onOpenUpdateLog={() => setIsUpdateLogModalOpen(true)}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
          onOpenDanceFloor={() => setIsDanceFloorOpen(true)}
          onOpenShop={() => setIsShopOpen(true)}
          mouseSensitivity={mouseSensitivity}
          onUpdateSensitivity={setMouseSensitivity}
          maxFloorUnlocked={maxFloorUnlocked}
        />
      )}

      {/* Entity Dance Floor Prototype Modal */}
      <EntityDanceFloorModal
        isOpen={isDanceFloorOpen}
        onClose={() => setIsDanceFloorOpen(false)}
      />

      {/* Permanent Upgrades Shop Modal */}
      <ShopModal
        isOpen={isShopOpen}
        onClose={() => setIsShopOpen(false)}
        coins={coins}
        upgrades={upgrades}
        onBuyUpgrade={(key, cost) => {
          if (coins < cost) return;
          setCoins((c) => {
            const next = c - cost;
            localStorage.setItem('horror_game_coins', next.toString());
            return next;
          });
          setUpgrades((prev) => {
            const next = { ...prev, [key]: (prev[key] || 0) + 1 };
            localStorage.setItem('horror_game_upgrades', JSON.stringify(next));
            return next;
          });
          horrorAudio.playItemInteract();
        }}
      />

      {/* Bestiary Entity 3D Index Modal */}
      <BestiaryModal
        isOpen={showBestiary}
        onClose={() => setShowBestiary(false)}
      />

      {/* Item & Equipment Index Modal */}
      <ItemIndexModal
        isOpen={isItemIndexModalOpen}
        onClose={() => setIsItemIndexModalOpen(false)}
      />

      {/* Jumpscare Index Modal */}
      <JumpscareIndexModal
        isOpen={isJumpscareIndexModalOpen}
        onClose={() => setIsJumpscareIndexModalOpen(false)}
        onPreviewJumpscare={(mType, mName) => {
          setIsJumpscareIndexModalOpen(false);
          setKilledByMonster({
            id: 'preview_monster',
            type: mType as MonsterEntity['type'],
            name: mName,
            x: 0,
            y: 0,
            z: 0,
            speed: 1.0,
            active: true,
            opacity: 1.0,
            distanceToPlayer: 0,
            state: 'jumpscare',
            jumpscareProgress: 1.0,
          });
          setGameState('jumpscare');
        }}
      />

      {/* Version Update Log Modal */}
      <UpdateLogModal
        isOpen={isUpdateLogModalOpen}
        onClose={() => setIsUpdateLogModalOpen(false)}
      />

      {/* Audio & Controls Settings Modal */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        mouseSensitivity={mouseSensitivity}
        onUpdateSensitivity={setMouseSensitivity}
        hudPopupsEnabled={hudPopupsEnabled}
        onToggleHUDPopups={handleToggleHUDPopups}
      />

      {/* Multiplayer Co-Op Lobby Modal */}
      <MultiplayerModal
        isOpen={isMultiplayerModalOpen}
        onClose={() => setIsMultiplayerModalOpen(false)}
        onStartMultiplayer={(cfg) => {
          setMultiplayerConfig(cfg);
          setIsMultiplayerModalOpen(false);
          loadFloor(1, undefined, cfg);
          setGameState('playing');
        }}
      />

      {/* Inventory Backpack Modal */}
      <InventoryModal
        inventory={inventory}
        equippedLight={equippedLight}
        equippedTool={equippedTool}
        equippedWard={equippedWard}
        isOpen={gameState === 'inventory'}
        onClose={() => setGameState('playing')}
        onUseItem={handleUseItem}
        onEquipItem={handleEquipItem}
        onDiscardItem={handleDiscardItem}
      />

      {/* Interactive Quest Terminal Puzzle Modal */}
      <QuestPuzzleModal
        isOpen={activePuzzle !== null}
        quest={activePuzzle?.quest || null}
        interactiveObject={activePuzzle?.interactiveObject || null}
        inventory={inventory}
        onClose={() => setActivePuzzle(null)}
        onSolvePuzzle={handleSolvePuzzle}
      />

      {/* Pause Menu */}
      <PauseMenu
        floorNumber={currentFloorNumber}
        isOpen={gameState === 'paused'}
        onResume={() => setGameState('playing')}
        onRestartFloor={() => {
          loadFloor(currentFloorNumber);
          setGameState('playing');
        }}
        onReturnToMenu={() => setGameState('menu')}
        mouseSensitivity={mouseSensitivity}
        onUpdateSensitivity={setMouseSensitivity}
        hudPopupsEnabled={hudPopupsEnabled}
        onToggleHUDPopups={handleToggleHUDPopups}
      />

      {/* Jumpscare & Death Overlay */}
      {gameState === 'jumpscare' && (
        <JumpscareOverlay
          monster={killedByMonster}
          floorNumber={currentFloorNumber}
          playerSanity={lastSanityBeforeDeath}
          proximity={killedByMonster?.distanceToPlayer}
          onRestartFloor={() => {
            loadFloor(currentFloorNumber);
            setGameState('playing');
          }}
          onRestartGame={() => {
            const freshInv = getDefaultInventory();
            setInventory(freshInv);
            setEquippedItem(freshInv[0]);
            loadFloor(1);
            setGameState('playing');
          }}
          onReturnToMenu={() => {
            setKilledByMonster(null);
            setGameState('menu');
          }}
        />
      )}

      {/* Victory Screen */}
      <VictoryModal
        isOpen={gameState === 'victory'}
        onRestartGame={() => {
          const freshInv = getDefaultInventory();
          setInventory(freshInv);
          setEquippedItem(freshInv[0]);
          loadFloor(1);
          setGameState('playing');
        }}
      />
    </div>
  );
}

from ursina import *
from ursina.prefabs.first_person_controller import FirstPersonController
import random
import time
import math

app = Ursina()
window.title = "Anomaly Breach: Identity Crisis (Python Edition)"
window.fullscreen = False
window.exit_button.visible = False
window.fps_counter.enabled = True

# --- GAME SYSTEM STATES ---
class GameState:
    MAIN_MENU = 0
    SAFE_ROOM = 1
    EXPLORATION = 2
    SPEEDRUN = 3
    JUMPSCARE = 4
    GAME_OVER = 5
    TERMINAL = 6
    VICTORY = 7

current_state = GameState.MAIN_MENU

# --- PROGRESSION & UPGRADE DATA ---
current_floor = 1
max_floor_unlocked = 1
coins = 0
relics_collected = 0
total_relics_needed = 3
elevator_unlocked = False

# Upgrade levels
player_upgrades = {
    "speed": 0,      # Max 5
    "stamina": 0,    # Max 5
    "stealth": 0,    # Max 5
    "battery": 0     # Max 5
}

# --- CONTROLLER STATS ---
health = 100
sanity = 100
stress = 0
flashlight_battery = 100
flashlight_active = True
stamina = 100
player_is_hidden = False
repel_aura_time = 0

# --- ITEM HOTBAR & LORE ---
inventory = ["Flashlight", "Sanity Pills", "Battery Pack"]
selected_slot = 0
discovered_notes = []
active_note_data = None

# --- AUDIO SIMULATION SYSTEM ---
class HorrorAudioSystem:
    def play_click(self): print("[Audio] Tactical Interface Click")
    def play_jumpscare(self): print("[Audio] ⚠️ BANSHEE BREACH JUMPSCARE SHRIEK!")
    def play_chime(self): print("[Audio] Crystal Seal Resonated")
    def play_hum(self): print("[Audio] Subterranean Ambient Hum Active")
    def play_consume(self): print("[Audio] Pill container opened / Battery engaged")
    def play_door(self): print("[Audio] Creaking rusted metal hinge")
    def play_lever(self): print("[Audio] Ancient gear grinding unsealed wall")

horror_audio = HorrorAudioSystem()

# --- FLOOR THEMES DATA (Port of FloorGenerator.ts) ---
FLOOR_THEMES = {
    1: { 'name': 'Floor 1: Subterranean Intake (Denial)', 'theme': 'industrial', 'wall_color': '#5a5a5a', 'floor_color': '#3d3d3d', 'ambient_color': '#708095', 'desc': 'Subject 774 Intake. Damp concrete echoes with the humming of broken containment grids.' },
    2: { 'name': 'Floor 2: Abandoned Sanatorium Ward (Isolation)', 'theme': 'asylum', 'wall_color': '#485e50', 'floor_color': '#2f3f35', 'ambient_color': '#5a7865', 'desc': 'Cracked tiles stained with suppressed memories. The air smells of formaldehyde.' },
    3: { 'name': 'Floor 3: Pitch-Black Sector (Memory Loss)', 'theme': 'blackout', 'wall_color': '#404048', 'floor_color': '#282830', 'ambient_color': '#111111', 'desc': 'Complete power grid blackout. Darkness consumes geometry unless lit by your lantern.' },
    4: { 'name': 'Floor 4: Whispering Catacombs (Guilt)', 'theme': 'catacombs', 'wall_color': '#5c453c', 'floor_color': '#362822', 'ambient_color': '#6e5040', 'desc': 'Unsettling subterranean dirt tunnels. Whispers of lost colleagues reverberate off stone.' },
    5: { 'name': 'Floor 5: Industrial Incinerator (Anger)', 'theme': 'industrial', 'wall_color': '#5c3d3d', 'floor_color': '#3a2525', 'ambient_color': '#7a4d4d', 'desc': 'Scorched iron grates glowing with embers of past regrets and failed research.' },
    6: { 'name': 'Floor 6: Erased Records Archive (Suppression)', 'theme': 'asylum', 'wall_color': '#4a4d40', 'floor_color': '#2e3028', 'ambient_color': '#5e6350', 'desc': 'Rusted file cabinets spilling erased subject histories. The truth is buried below.' },
    7: { 'name': 'Floor 7: Sludge Sub-Basement (Decay)', 'theme': 'catacombs', 'wall_color': '#3c4d46', 'floor_color': '#222d28', 'ambient_color': '#4d635a', 'desc': 'Toxic drainage canals where inky entity sludge pools beneath the metal walkways.' },
    8: { 'name': 'Floor 8: Silent Burial Crypts (Mourning)', 'theme': 'catacombs', 'wall_color': '#4d3d4d', 'floor_color': '#2e222e', 'ambient_color': '#635063', 'desc': 'Ancient memorial stone vaults. Heavy silence envelopes approaching shadow reapers.' },
    9: { 'name': 'Floor 9: Containment Vault 9 (Bargaining)', 'theme': 'lab', 'wall_color': '#3d4d5a', 'floor_color': '#25303a', 'ambient_color': '#506375', 'desc': 'Reinforced bio-hazard metal grids where the Resonance Core was first constructed.' },
    10: { 'name': 'Floor 10: Shadow Citadel Gate (Threshold)', 'theme': 'void', 'wall_color': '#3d3d52', 'floor_color': '#252538', 'ambient_color': '#525270', 'desc': 'Halfway into the void. The line between reality and hallucination dissolves.' },
    11: { 'name': 'Floor 11: Blood Siren Chamber (Remorse)', 'theme': 'blood', 'wall_color': '#612525', 'floor_color': '#3d1616', 'ambient_color': '#8a3333', 'desc': 'Walls drenched in crimson resonance. The siren call lures wanderers into traps.' },
    12: { 'name': 'Floor 12: Mind Void Chasm (Despair)', 'theme': 'void', 'wall_color': '#2a2d3d', 'floor_color': '#181b28', 'ambient_color': '#3d4563', 'desc': 'Floating steel catwalks suspended over endless abyssal dark.' },
    13: { 'name': 'Floor 13: Delusion Corridor (Hallucination)', 'theme': 'blackout', 'wall_color': '#3b384d', 'floor_color': '#211e30', 'ambient_color': '#554f73', 'desc': 'Eerie plush carpets that dampen footsteps while shadowy phantoms shift in view.' },
    14: { 'name': 'Floor 14: Tormented Vault (Penance)', 'theme': 'bunker', 'wall_color': '#453a4d', 'floor_color': '#282030', 'ambient_color': '#5c4e66', 'desc': 'Chambers bound with spectral chains where researchers sought to trap their guilt.' },
    15: { 'name': 'Floor 15: Soul Crucible (Judgment)', 'theme': 'void', 'wall_color': '#2d3b4d', 'floor_color': '#1a2330', 'ambient_color': '#425773', 'desc': 'Ancient porcelain tiles glowing with ethereal blue flame.' },
    16: { 'name': 'Floor 16: Mirror Realm (Self-Confrontation)', 'theme': 'blackout', 'wall_color': '#383b48', 'floor_color': '#20222d', 'ambient_color': '#515568', 'desc': 'Pitch-black walls reflecting your own inner shadow back at you.' },
    17: { 'name': 'Floor 17: Abyssal Trenches (Surrender)', 'theme': 'catacombs', 'wall_color': '#203338', 'floor_color': '#101d21', 'ambient_color': '#335057', 'desc': 'Subterranean deep ocean trench layout with bioluminescent lure entities.' },
    18: { 'name': 'Floor 18: Nightmare Core (Terror)', 'theme': 'blood', 'wall_color': '#4d2020', 'floor_color': '#2e1010', 'ambient_color': '#733030', 'desc': 'Grate floors dripping with heat. Horned dread lurkers wander the narrow corridors.' },
    19: { 'name': 'Floor 19: Sanctum of Echoes (Resolution)', 'theme': 'bunker', 'wall_color': '#383842', 'floor_color': '#202028', 'ambient_color': '#535363', 'desc': 'The final barrier before the Core. The air vibrates with memory audio transcriptions.' },
    20: { 'name': 'Floor 20: The Resonance Core (Acceptance / Truth)', 'theme': 'void', 'wall_color': '#423852', 'floor_color': '#261e33', 'ambient_color': '#63537d', 'desc': 'The deep heart of the facility. Face the Dread Lurker and Nightmare Banshee.' }
}

def get_theme(fl):
    return FLOOR_THEMES.get(fl, {
        'name': f'Floor {fl}: Subterranean Deep Core',
        'theme': 'void',
        'wall_color': '#30283c',
        'floor_color': '#1e1826',
        'ambient_color': '#4e3e5c',
        'desc': 'Uncharted depths of the breach anomaly. Heavy temporal distortion active.'
    })

# --- MAZE PROCEDURAL BUILDER & TILE MAP ---
maze_grid = []
maze_width = 16
maze_height = 16

def create_maze_layout(w, h):
    grid = [[1 for _ in range(w)] for _ in range(h)]
    stack = [(2, 2)]
    grid[2][2] = 0
    while stack:
        cx, cz = stack[-1]
        neighbors = []
        for dx, dz in [(-2, 0), (2, 0), (0, -2), (0, 2)]:
            nx, nz = cx + dx, cz + dz
            if 0 < nx < w - 1 and 0 < nz < h - 1:
                if grid[nz][nx] == 1:
                    neighbors.append((nx, nz, dx, dz))
        if neighbors:
            nx, nz, dx, dz = random.choice(neighbors)
            grid[cz + dz//2][cx + dx//2] = 0
            grid[nz][nx] = 0
            stack.append((nx, nz))
        else:
            stack.pop()
    
    # Entrance & Elevator Corridors
    for x in range(1, 4):
        for z in range(1, 4):
            grid[z][x] = 0
    for x in range(w-4, w-1):
        for z in range(h-4, h-1):
            grid[z][x] = 0
            
    return grid

# --- WORLD GEOMETRY & ENTITY REFERENCES ---
world_mesh_entities = []
interactable_entities = []
monster_stalkers = []
light_sources = []

# --- MAIN CONTROLLER COMPONENT ---
fp_controller = FirstPersonController(y=1, enabled=False)
fp_controller.gravity = 0.5
fp_controller.mouse_sensitivity = Vec2(40, 40)
fp_controller.speed = 6

# Flashlight Spot Entity (child of camera)
player_flashlight = Spotlight(parent=camera, position=(0.2, -0.2, 0), rotation=(0,0,0), color=color.white, scale=12, enabled=False)

# Ambient Static/Pulsing Light
ambient_tracker = AmbientLight(color=color.black)

# --- USER INTERFACE OBJECTS (Panda3D / Ursina UI) ---
menu_canvas = Entity(parent=camera.ui)
hud_canvas = Entity(parent=camera.ui, enabled=False)
safe_room_canvas = Entity(parent=camera.ui, enabled=False)
jumpscare_canvas = Entity(parent=camera.ui, enabled=False)
gameover_canvas = Entity(parent=camera.ui, enabled=False)
note_reading_canvas = Entity(parent=camera.ui, enabled=False)
victory_canvas = Entity(parent=camera.ui, enabled=False)

# Static glitch overlay for monster distance
static_screen_overlay = Entity(parent=camera.ui, model='quad', color=color.rgba(255, 0, 0, 0), scale=2, z=-1)

# Visual state form overlay for Speedrun Mode
flash_color_overlay = Entity(parent=camera.ui, model='quad', color=color.rgba(0,0,0,0), scale=2, z=-2)
speedrun_form_label = Text(text="", parent=camera.ui, scale=6, origin=(0, 0), color=color.red, z=-3, enabled=False)

# --- INITIALIZE CANVAS UI ---
# Menu UI
Text("ANOMALY BREACH", parent=menu_canvas, y=0.32, scale=4, origin=(0, 0), color=color.red, font='calibri')
Text("Identity Crisis — Python Ursina Edition", parent=menu_canvas, y=0.23, scale=1.6, origin=(0, 0), color=color.gray)

# Safe Room Terminal UI
terminal_container = Entity(parent=safe_room_canvas, model='quad', color=color.rgb(10, 16, 12), scale=(1.2, 0.8), position=(0, 0))
terminal_title = Text("S.A.F.E. RECOVERY NETWORK", parent=safe_room_canvas, scale=2, origin=(0,0), y=0.33, color=color.green)
terminal_info = Text("Credits: 0 Aether Credits  |  Floor Progress: 1/20", parent=safe_room_canvas, scale=1.4, origin=(0,0), y=0.25, color=color.light_gray)

# Notes scroll UI
note_scroller = Entity(parent=note_reading_canvas, model='quad', color=color.rgb(20, 20, 18), scale=(1.0, 0.7), position=(0, 0))
note_title_txt = Text("Research Log Journal", parent=note_reading_canvas, scale=1.8, origin=(0,0), y=0.28, color=color.gold)
note_body_txt = Text("", parent=note_reading_canvas, scale=1.3, origin=(0,0.5), y=0.20, x=-0.45, color=color.white)

# Victory Canvas
Text("THE ANOMALY RECOVERED", parent=victory_canvas, scale=3.5, origin=(0,0), y=0.25, color=color.gold)
Text("You survived the descent of all 20 floors,\nunsealed the forgotten research sanctuaries,\nand escaped the mind void.", parent=victory_canvas, scale=1.5, origin=(0,0), y=0.1, color=color.white)

# --- HELPER TRIGGERS & DESTRUCTION ---
def clear_all_geometry():
    global world_mesh_entities, interactable_entities, monster_stalkers, light_sources
    for item in world_mesh_entities: destroy(item)
    for item in interactable_entities: destroy(item)
    for item in monster_stalkers: destroy(item)
    for item in light_sources: destroy(item)
    world_mesh_entities.clear()
    interactable_entities.clear()
    monster_stalkers.clear()
    light_sources.clear()

def return_to_main_menu():
    global current_state
    current_state = GameState.MAIN_MENU
    clear_all_geometry()
    menu_canvas.enabled = True
    hud_canvas.enabled = False
    safe_room_canvas.enabled = False
    jumpscare_canvas.enabled = False
    gameover_canvas.enabled = False
    note_reading_canvas.enabled = False
    victory_canvas.enabled = False
    fp_controller.enabled = False
    player_flashlight.enabled = False
    mouse.locked = False

# --- PROGRESSIVE LEVEL ENGINE ---
def load_floor_level(floor_number):
    global current_state, maze_grid, maze_width, maze_height, relics_collected, total_relics_needed, elevator_unlocked, repel_aura_time
    current_state = GameState.EXPLORATION
    menu_canvas.enabled = False
    safe_room_canvas.enabled = False
    jumpscare_canvas.enabled = False
    gameover_canvas.enabled = False
    victory_canvas.enabled = False
    hud_canvas.enabled = True
    
    clear_all_geometry()
    
    relics_collected = 0
    elevator_unlocked = False
    repel_aura_time = 0
    
    theme_info = get_theme(floor_number)
    wall_hex = theme_info['wall_color']
    floor_hex = theme_info['floor_color']
    ambient_hex = theme_info['ambient_color']
    
    maze_width = 14 + floor_number * 2
    maze_height = 14 + floor_number * 2
    maze_grid = create_maze_layout(maze_width, maze_height)
    
    # 3D Material colors from HEX values
    wall_col = color.hex(wall_hex)
    floor_col = color.hex(floor_hex)
    ambient_tracker.color = color.hex(ambient_hex) * 0.42
    
    # Spawning the dungeon meshes
    for z in range(maze_height):
        for x in range(maze_width):
            if maze_grid[z][x] == 1:
                # Wall Block (Height 3)
                block = Entity(model='cube', scale=(2, 3, 2), position=(x*2, 1.5, z*2), color=wall_col, texture='white_cube', collider='box')
                world_mesh_entities.append(block)
            else:
                # Floor Tile
                fl_tile = Entity(model='plane', scale=(2, 1, 2), position=(x*2, 0, z*2), color=floor_col, texture='white_cube')
                world_mesh_entities.append(fl_tile)
                # Ceiling Tile
                cl_tile = Entity(model='plane', scale=(2, 1, 2), position=(x*2, 3, z*2), color=floor_col * 0.4, rotation_x=180)
                world_mesh_entities.append(cl_tile)
                
    # Procedural placement of Core Relics
    open_locations = []
    for z in range(2, maze_height-2):
        for x in range(2, maze_width-2):
            if maze_grid[z][x] == 0:
                open_locations.append((x, z))
                
    random.shuffle(open_locations)
    
    # 1. Spawning 3 Core Relics
    for r in range(3):
        if open_locations:
            rx, rz = open_locations.pop()
            relic = Entity(model='octahedron', scale=0.6, position=(rx*2, 1.0, rz*2), color=color.cyan, collider='box')
            relic.obj_id = f"relic_{r}"
            relic.obj_type = "core_relic"
            relic.label = f"💎 Extraction Core Relic #{r+1} [Extract to Power Elevator]"
            relic.interacted = False
            interactable_entities.append(relic)
            
            # Ambient relic particle pulse indicator
            relic_light = PointLight(parent=relic, position=(0,0,0), color=color.cyan, scale=4)
            light_sources.append(relic_light)

    # 2. Spawn 1-2 Secret Rooms (Sanctuary Vaults)
    secret_placed = False
    for z in range(3, maze_height - 3):
        for x in range(3, maze_width - 3):
            if maze_grid[z][x] == 1: # Wall
                if maze_grid[z][x-1] == 0 and maze_grid[z][x+1] == 1 and maze_grid[z+1][x+1] == 1:
                    # Clear secret walls on grid
                    maze_grid[z][x] = 0
                    maze_grid[z][x+1] = 0
                    maze_grid[z+1][x+1] = 0
                    
                    # Spawn Secret Illusion Wall
                    sec_wall = Entity(model='cube', scale=(2.0, 3.0, 2.0), position=(x*2, 1.5, z*2), color=color.hex('#1e1b4b'), texture='white_cube', collider='box')
                    sec_wall.obj_id = f"secret_wall_{floor_number}"
                    sec_wall.obj_type = "secret_wall"
                    sec_wall.label = "🔍 Mysterious Crack Illusion Wall [Find Environmental Clue / Switch]"
                    sec_wall.interacted = False
                    interactable_entities.append(sec_wall)
                    
                    # Spawn decorative glowing runes on the illusion wall
                    rune = Entity(model='quad', scale=1.2, position=(x*2, 1.5, z*2 - 1.01), color=color.cyan, texture='white_cube', parent=sec_wall)
                    
                    # Inside Secret Room: Sanity Altar
                    ax, az = x+1, z
                    altar = Entity(model='cylinder', scale=(1.2, 0.9, 1.2), position=(ax*2, 0.45, az*2), color=color.hex('#06b6d4'), collider='box')
                    altar.obj_id = f"altar_{floor_number}"
                    altar.obj_type = "sanity_altar"
                    altar.label = "✨ Sanctuary Purification Altar [Restores Sanity & Purifies Aura]"
                    altar.interacted = False
                    interactable_entities.append(altar)
                    
                    # Inside Secret Room: Secret Manuscript Chest
                    cx, cz = x+1, z+1
                    chest = Entity(model='cube', scale=(1.0, 0.6, 0.6), position=(cx*2, 0.3, cz*2), color=color.hex('#b45309'), collider='box')
                    chest.obj_id = f"chest_{floor_number}"
                    chest.obj_type = "loot_crate"
                    chest.item_inside = "Adrenaline Shot"
                    chest.label = "🗡️ Secret Sanctuary Armory [Contains ADRENALINE COMBAT SHOT]"
                    chest.interacted = False
                    interactable_entities.append(chest)
                    
                    # Environmental switch (Secret Lever) elsewhere in maze
                    if open_locations:
                        lx, lz = open_locations.pop()
                        lever = Entity(model='cylinder', scale=(0.5, 1.0, 0.5), position=(lx*2, 0.5, lz*2), color=color.dark_gray, collider='box')
                        lever.obj_id = f"lever_{floor_number}"
                        lever.obj_type = "secret_lever"
                        lever.linked_wall_id = f"secret_wall_{floor_number}"
                        lever.label = "🗿 Ancient Stone Rune Lever [Interact to Dissolve Illusion Wall]"
                        lever.interacted = False
                        interactable_entities.append(lever)
                        
                        # Add a distinct light above the switch
                        lever_light = PointLight(parent=lever, position=(0, 1.2, 0), color=color.azure, scale=3)
                        light_sources.append(lever_light)
                    
                    secret_placed = True
                    break
        if secret_placed:
            break

    # 3. Supply Crates (Loot Crates)
    loot_pool = ["Battery Pack", "Sanity Pills", "Lockpick", "Sacred Cross", "Adrenaline Shot"]
    num_crates = 4
    for i in range(num_crates):
        if open_locations:
            cx, cz = open_locations.pop()
            crate = Entity(model='cube', scale=(0.8, 0.7, 0.8), position=(cx*2, 0.35, cz*2), color=color.hex('#854d0e'), texture='white_cube', collider='box')
            crate.obj_id = f"crate_{floor_number}_{i}"
            crate.obj_type = "loot_crate"
            crate.item_inside = random.choice(loot_pool)
            crate.label = f"Supply Crate [Contains potential tech/supplies]"
            crate.interacted = False
            interactable_entities.append(crate)
            
    # 4. Lore Journal Notes
    if open_locations:
        nx, nz = open_locations.pop()
        note = Entity(model='quad', scale=0.5, position=(nx*2, 0.1, nz*2), color=color.white, rotation_x=90, collider='box')
        note.obj_id = f"note_{floor_number}"
        note.obj_type = "lore_note"
        note.title = f"Research Log #{floor_number}: Eleanor's Locket"
        note.text = f"Subject Eleanor (Vance's Daughter) was containment priority zero.\nDr. Vance spent years attempting to dissolve her core fears with electromagnetic frequencies.\nInstead, her mind void expanded, constructing the monstrosity below Floor 20.\nIf you find the Ancient Stone Rune Levers, pull them to bypass her sanctuary locks.\nSAFE Code clue: {740 + floor_number}"
        note.label = "📜 Research Journal Entry [Press E to Read]"
        note.interacted = False
        interactable_entities.append(note)

    # 5. Combination Floor Safe
    if open_locations:
        sx, sz = open_locations.pop()
        safe = Entity(model='cube', scale=(0.8, 0.8, 0.8), position=(sx*2, 0.4, sz*2), color=color.rgb(20,20,25), collider='box')
        safe.obj_id = f"safe_{floor_number}"
        safe.obj_type = "combination_safe"
        safe.combo_code = str(740 + floor_number)
        safe.item_inside = "Sacred Cross"
        safe.label = "🔐 Reinforced Floor Safe [3-Digit Combination Code Required]"
        safe.interacted = False
        interactable_entities.append(safe)

    # 6. Doors (Corridor choke points)
    door_count = 0
    for z in range(2, maze_height - 2):
        for x in range(2, maze_width - 2):
            if maze_grid[z][x] == 0:
                is_choke = (maze_grid[z][x-1] == 1 and maze_grid[z][x+1] == 1 and maze_grid[z-1][x] == 0 and maze_grid[z+1][x] == 0) or \
                           (maze_grid[z-1][x] == 1 and maze_grid[z+1][x] == 1 and maze_grid[z][x-1] == 0 and maze_grid[z][x+1] == 0)
                if is_choke and (x > 3 or z > 3) and door_count < 3:
                    is_locked = (door_count % 2 == 1)
                    door = Entity(model='cube', scale=(1.8, 2.6, 0.12), position=(x*2, 1.3, z*2), color=color.hex('#451a03') if not is_locked else color.hex('#450a0a'), collider='box')
                    door.obj_id = f"door_{floor_number}_{door_count}"
                    door.obj_type = "corridor_door"
                    door.is_locked = is_locked
                    door.is_open = False
                    door.label = "🚪 Heavy Corridor Door [Press E to Open / Close]" if not is_locked else "🔒 Locked security door! Requires Lockpick."
                    door.interacted = False
                    interactable_entities.append(door)
                    door_count += 1

    # 7. Hiding Lockers
    for i in range(2):
        if open_locations:
            lx, lz = open_locations.pop()
            locker = Entity(model='cube', scale=(0.9, 2.3, 0.9), position=(lx*2, 1.15, lz*2), color=color.hex('#475569'), collider='box')
            locker.obj_id = f"locker_{floor_number}_{i}"
            locker.obj_type = "locker"
            locker.label = "🗄️ Storage Locker [Press E to step inside and hide]"
            locker.interacted = False
            interactable_entities.append(locker)

    # 8. Extraction Descent Elevator (far corner)
    elevator = Entity(model='cube', scale=(2.2, 3.0, 2.2), position=((maze_width-2)*2, 1.5, (maze_height-2)*2), color=color.gray, texture='white_cube', collider='box')
    elevator.obj_id = f"elevator_{floor_number}"
    elevator.obj_type = "descent_elevator"
    elevator.label = "Extraction Elevator [Locked: Extract all 3 Core Relics to activate power]"
    elevator.interacted = False
    interactable_entities.append(elevator)
    
    # Yellow glowing outline light above elevator
    elev_light = PointLight(parent=elevator, position=(0, 1.8, 0), color=color.green, scale=5)
    light_sources.append(elev_light)

    # Spawning Floor Monsters (porting types)
    stalker_types = [
        ("SILENT_LURKER", "The Hollow Stalker", 1.1),
        ("OCULUS_CHASER", "The Eye-Gouger Revenant", 1.2),
        ("INK_SLUDGE", "Abyssal Sludge Leviathan", 1.15),
        ("BLIND_STALKER", "Obsidian Spiked Gargoyle", 1.2),
        ("SIGHTLESS_SCREAMER", "Screaming Void Phantom", 1.2),
        ("SHADE_OF_DARKNESS", "Singularity Anomaly", 1.25),
        ("CRAWLING_WRAITH", "Six-Legged Nightmare Crawler", 1.3),
        ("DREAD_LURKER", "Dread Horned Incubus", 1.4)
    ]
    stalker_type, stalker_name, stalker_speed = stalker_types[(floor_number-1) % len(stalker_types)]
    
    # Spawn monster in far hallway
    mx, mz = maze_width - 3, maze_height - 3
    monster = Entity(model='cube', scale=(0.9, 2.4, 0.9), position=(mx*2, 1.2, mz*2), color=color.black, collider='box')
    monster.type = stalker_type
    monster.name = stalker_name
    monster.speed = stalker_speed + (floor_number * 0.03) # Increases with floor depth
    monster_stalkers.append(monster)
    
    # Glowing eyes for monster
    eyes = Entity(model='sphere', scale=0.15, position=(0, 0.8, -0.42), color=color.red, parent=monster)

    # Position player at spawn area
    fp_controller.position = (4, 1, 4)
    fp_controller.rotation = (0, 0, 0)
    fp_controller.enabled = True
    player_flashlight.enabled = True
    mouse.locked = True

# --- EXECUTING ITEM INTERACTIONS ---
hud_notification = Text("", position=(-0.4, -0.32), scale=1.5, color=color.yellow)

def show_hud_notification(msg):
    hud_notification.text = msg
    invoke(lambda: setattr(hud_notification, 'text', ""), delay=4)

def execute_interaction(obj):
    global relics_collected, elevator_unlocked, coins, sanity, flashlight_battery, repel_aura_time, player_is_hidden
    
    if obj.obj_type == "core_relic":
        obj.interacted = True
        relics_collected += 1
        horror_audio.play_chime()
        destroy(obj)
        show_hud_notification(f"💎 Core Relic Extracted! [{relics_collected}/3 relics collected]")
        coins += 75
        
        if relics_collected >= total_relics_needed:
            elevator_unlocked = True
            show_hud_notification("💎 Extraction Elevator Online! Descent gate unsealed.")
            
    elif obj.obj_type == "secret_lever":
        obj.interacted = True
        horror_audio.play_lever()
        show_hud_notification("🔓 SECRET SANCTUARY UNSEALED! The illusion wall has dissolved.")
        
        # Unseal linked wall
        for target in interactable_entities:
            if hasattr(target, 'obj_id') and target.obj_id == obj.linked_wall_id:
                target.interacted = True
                # Remove wall obstacle block completely
                target.collider = None
                target.color = color.rgba(0,0,0,50)
                target.scale = (2.0, 0.05, 2.0)
                target.y = 0.02
                break
                
    elif obj.obj_type == "secret_wall":
        show_hud_notification("🔍 Cracked Illusion Wall. Find environmental rune lever to dissolve.")
        
    elif obj.obj_type == "sanity_altar":
        obj.interacted = True
        sanity = 100
        flashlight_battery = 100
        repel_aura_time = 15
        horror_audio.play_chime()
        show_hud_notification("✨ Purification Fountain Bath: Sanity and Battery restored! Repel Aura Active.")
        
    elif obj.obj_type == "loot_crate":
        obj.interacted = True
        item = obj.item_inside
        horror_audio.play_consume()
        destroy(obj)
        
        if len(inventory) < 8:
            inventory.append(item)
            show_hud_notification(f"🎒 Discovered: {item} (Added to inventory hotbar)")
        else:
            show_hud_notification("🎒 Backpack full! Consume an item to free space.")
            
    elif obj.obj_type == "lore_note":
        global active_note_data
        horror_audio.play_click()
        active_note_data = obj
        note_body_txt.text = obj.text
        note_title_txt.text = obj.title
        note_reading_canvas.enabled = True
        fp_controller.enabled = False
        mouse.locked = False
        
    elif obj.obj_type == "combination_safe":
        if "Lockpick" in inventory:
            obj.interacted = True
            inventory.remove("Lockpick")
            inventory.append(obj.item_inside)
            horror_audio.play_lever()
            show_hud_notification(f"🔓 Safe Picked Open! Obtained: {obj.item_inside}")
            destroy(obj)
        else:
            show_hud_notification(f"🔒 Locked Safe! Code clue is {obj.combo_code}. Requires Lockpick or manual crack.")

    elif obj.obj_type == "corridor_door":
        if obj.is_locked:
            if "Lockpick" in inventory:
                inventory.remove("Lockpick")
                obj.is_locked = False
                obj.is_open = True
                obj.collider = None
                obj.rotation_y = 90
                horror_audio.play_door()
                show_hud_notification("🔓 Locked heavy door unbolted and swung open!")
            else:
                show_hud_notification("🔒 Door locked! Find a Lockpick in supply crates.")
        else:
            obj.is_open = not obj.is_open
            obj.collider = None if obj.is_open else 'box'
            obj.rotation_y = 90 if obj.is_open else 0
            horror_audio.play_door()

    elif obj.obj_type == "locker":
        player_is_hidden = not player_is_hidden
        if player_is_hidden:
            fp_controller.enabled = False
            fp_controller.position = obj.position
            show_hud_notification("🗄️ Hiding in Locker. Stalker visibility reduced to zero. [E] to exit.")
        else:
            fp_controller.enabled = True
            fp_controller.position = obj.position + Vec3(0, 0, 1.2)
            show_hud_notification("Step out of locker.")

    elif obj.obj_type == "descent_elevator":
        if elevator_unlocked:
            transition_to_safe_room()
        else:
            show_hud_notification("🔒 Elevator unpowered! Extract all 3 Core Relics.")

# --- NAVIGATION FLOWS ---
def transition_to_safe_room():
    global current_state, current_floor, max_floor_unlocked, coins
    current_state = GameState.SAFE_ROOM
    fp_controller.enabled = False
    player_flashlight.enabled = False
    mouse.locked = False
    hud_canvas.enabled = False
    safe_room_canvas.enabled = True
    
    # Update stats
    current_floor += 1
    max_floor_unlocked = max(max_floor_unlocked, current_floor)
    
    # Render upgraded stats on Terminal screen
    terminal_info.text = f"Credits: {coins} Aether Credits  |  Floor Progress: {current_floor}/20\n\nUpgrades Levels:\n• Speed (Lv {player_upgrades['speed']}/5) — Cost: {(player_upgrades['speed']+1)*120}\n• Stamina (Lv {player_upgrades['stamina']}/5) — Cost: {(player_upgrades['stamina']+1)*120}\n• Stealth (Lv {player_upgrades['stealth']}/5) — Cost: {(player_upgrades['stealth']+1)*120}\n• Battery (Lv {player_upgrades['battery']}/5) — Cost: {(player_upgrades['battery']+1)*120}"

def buy_terminal_upgrade(upgrade_key):
    global coins
    level = player_upgrades[upgrade_key]
    if level >= 5:
        show_hud_notification("Upgrade Maxed Out!")
        return
    cost = (level + 1) * 120
    if coins >= cost:
        coins -= cost
        player_upgrades[upgrade_key] += 1
        horror_audio.play_chime()
        transition_to_safe_room() # Refresh UI text
    else:
        show_hud_notification("Insufficient Aether Credits!")

# --- UI ON-CLICK TRIGGERS ---
def start_survival_run():
    global current_floor
    current_floor = 1
    load_floor_level(current_floor)

def enter_terminal_saferoom():
    global current_floor
    current_floor = 0 # trigger saferoom
    transition_to_safe_room()

# Build Menu Canvas Buttons
Button(text="Enter Safe Room", parent=menu_canvas, y=0.04, scale=(0.35, 0.075), color=color.dark_gray, on_click=enter_terminal_saferoom)
Button(text="Explore Anomaly (Floor 1)", parent=menu_canvas, y=-0.05, scale=(0.35, 0.075), color=color.dark_gray, on_click=start_survival_run)
Button(text="Speedrun Mode (Escape)", parent=menu_canvas, y=-0.14, scale=(0.35, 0.075), color=color.azure, on_click=lambda: init_speedrun_runner())
Button(text="Quit Breach", parent=menu_canvas, y=-0.23, scale=(0.35, 0.075), color=color.red, on_click=application.quit)

# Terminal Menu Buttons
Button(text="Speed +", parent=safe_room_canvas, x=-0.3, y=0, scale=(0.18, 0.07), color=color.dark_gray, on_click=lambda: buy_terminal_upgrade("speed"))
Button(text="Stamina +", parent=safe_room_canvas, x=-0.1, y=0, scale=(0.18, 0.07), color=color.dark_gray, on_click=lambda: buy_terminal_upgrade("stamina"))
Button(text="Stealth +", parent=safe_room_canvas, x=0.1, y=0, scale=(0.18, 0.07), color=color.dark_gray, on_click=lambda: buy_terminal_upgrade("stealth"))
Button(text="Battery +", parent=safe_room_canvas, x=0.3, y=0, scale=(0.18, 0.07), color=color.dark_gray, on_click=lambda: buy_terminal_upgrade("battery"))

Button(text="Descend to Next Level", parent=safe_room_canvas, y=-0.15, scale=(0.35, 0.08), color=color.green, on_click=lambda: load_floor_level(current_floor))
Button(text="Return to Main Menu", parent=safe_room_canvas, y=-0.25, scale=(0.35, 0.08), color=color.red, on_click=return_to_main_menu)

# Note reading buttons
Button(text="Close Note", parent=note_reading_canvas, y=-0.28, scale=(0.22, 0.07), color=color.dark_gray, on_click=lambda: close_active_note())

def close_active_note():
    note_reading_canvas.enabled = False
    fp_controller.enabled = True
    mouse.locked = True

# GameOver Buttons
Text("YOU WERE ASSIMILATED", parent=gameover_canvas, y=0.2, scale=4, origin=(0, 0), color=color.red)
Button(text="Return to Menu", parent=gameover_canvas, y=-0.1, scale=(0.35, 0.08), color=color.dark_gray, on_click=return_to_main_menu)

# Victory Buttons
Button(text="Return to Menu", parent=victory_canvas, y=-0.18, scale=(0.35, 0.08), color=color.dark_gray, on_click=return_to_main_menu)

# --- JUMPSCARE TRIGGER ---
jumpscare_shriek_text = Text("FATAL ANOMALY BREACH", parent=jumpscare_canvas, scale=8, origin=(0,0), color=color.red, enabled=False)

def execute_jumpscare():
    global current_state
    current_state = GameState.JUMPSCARE
    fp_controller.enabled = False
    player_flashlight.enabled = False
    hud_canvas.enabled = False
    jumpscare_canvas.enabled = True
    jumpscare_shriek_text.enabled = True
    horror_audio.play_jumpscare()
    invoke(transition_to_gameover, delay=2.0)

def transition_to_gameover():
    global current_state
    current_state = GameState.GAME_OVER
    jumpscare_canvas.enabled = False
    jumpscare_shriek_text.enabled = False
    gameover_canvas.enabled = True
    mouse.locked = False

# --- SPEEDRUN ESCAPE RUNNER MODE ---
speedrun_z = 0
speedrun_speed = 22
speedrun_obstacles = []
last_form_switch = 0
music_pulse_intensity = 0

def init_speedrun_runner():
    global current_state, speedrun_z, speedrun_speed, stamina, health
    current_state = GameState.SPEEDRUN
    menu_canvas.enabled = False
    hud_canvas.enabled = True
    fp_controller.enabled = False
    
    stamina = 100
    health = 100
    speedrun_z = 0
    speedrun_speed = 22
    
    camera.position = (0, 1, 0)
    camera.rotation = (0, 0, 0)
    
    clear_all_geometry()
    
    # Infinite corridor simulator base floor and walls
    base_floor = Entity(model='plane', scale=(30, 1, 3000), color=color.rgb(15, 12, 12), texture='white_cube', texture_scale=(30, 3000), z=1500)
    world_mesh_entities.append(base_floor)
    
    left_wall = Entity(model='cube', scale=(1, 10, 3000), position=(-6, 5, 1500), color=color.hex('#3c2525'), texture='white_cube')
    world_mesh_entities.append(left_wall)
    
    right_wall = Entity(model='cube', scale=(1, 10, 3000), position=(6, 5, 1500), color=color.hex('#3c2525'), texture='white_cube')
    world_mesh_entities.append(right_wall)

def trigger_speedrun_obstacle():
    # Spawns obstacles ahead of camera lane
    spawn_z = camera.z + 160
    lane = random.choice([-3, 0, 3])
    r = random.random()
    if r < 0.4:
        obs = Entity(model='cube', color=color.hex('#7f1d1d'), scale=(2.5, 1.4, 1), position=(lane, 0.7, spawn_z), collider='box')
        obs.obs_type = "hurdle"
    elif r < 0.8:
        obs = Entity(model='cube', color=color.light_gray, scale=(2.5, 0.5, 1), position=(lane, 1.9, spawn_z), collider='box')
        obs.obs_type = "pipe"
    else:
        obs = Entity(model='plane', color=color.black, scale=(3, 0.1, 5), position=(lane, 0.01, spawn_z))
        obs.obs_type = "sludge"
    speedrun_obstacles.append(obs)

# --- ENGINE TICK UPDATE loop ---
stamina_bar_ui = Entity(parent=hud_canvas, model='quad', color=color.green, scale=(0.35, 0.02), position=(-0.65, 0.43), origin=(-0.5, 0))
sanity_bar_ui = Entity(parent=hud_canvas, model='quad', color=color.azure, scale=(0.35, 0.02), position=(-0.65, 0.39), origin=(-0.5, 0))
health_bar_ui = Entity(parent=hud_canvas, model='quad', color=color.red, scale=(0.35, 0.02), position=(-0.65, 0.35), origin=(-0.5, 0))
battery_bar_ui = Entity(parent=hud_canvas, model='quad', color=color.yellow, scale=(0.35, 0.02), position=(-0.65, 0.31), origin=(-0.5, 0))

hud_text_status = Text("", parent=hud_canvas, position=(-0.82, 0.25), scale=1.4, color=color.white)
hud_hotbar_display = Text("", parent=hud_canvas, position=(-0.35, -0.42), scale=1.5, color=color.white)
quest_objective_hud = Text("", parent=hud_canvas, position=(0.32, 0.45), scale=1.4, color=color.light_gray)

def update():
    global stamina, health, sanity, flashlight_battery, repel_aura_time, speedrun_z, last_form_switch, music_pulse_intensity, player_is_hidden, selected_slot
    
    if current_state == GameState.MAIN_MENU or current_state == GameState.GAME_OVER or current_state == GameState.TERMINAL:
        return

    # 1. EXPLORATION HORROR TICK
    if current_state == GameState.EXPLORATION:
        dt = time.dt
        
        # Protective repelling shield ticking
        if repel_aura_time > 0:
            repel_aura_time -= dt
            
        # Stamina mechanics
        is_moving = held_keys['w'] or held_keys['a'] or held_keys['s'] or held_keys['d']
        is_sprinting = held_keys['shift'] and is_moving
        
        # Stealth factor upgrade levels decreases stamina drain
        stamina_upgrade = player_upgrades["stamina"]
        drain_rate = 20 - (stamina_upgrade * 2.2)
        
        if is_sprinting and stamina > 0:
            stamina = max(0, stamina - dt * drain_rate)
            fp_controller.speed = 10 + player_upgrades["speed"] * 0.8
        else:
            stamina = min(100, stamina + dt * 14)
            fp_controller.speed = 6 + player_upgrades["speed"] * 0.6
            
        # Flashlight battery consumption
        if flashlight_active and flashlight_battery > 0:
            bat_upgrade = player_upgrades["battery"]
            flashlight_battery = max(0, flashlight_battery - dt * (1.5 - bat_upgrade * 0.18))
            player_flashlight.color = color.white if flashlight_battery > 20 else color.hex('#fcd34d')
        elif flashlight_battery <= 0:
            player_flashlight.enabled = False
            
        # UI updates
        stamina_bar_ui.scale_x = (stamina / 100) * 0.35
        sanity_bar_ui.scale_x = (sanity / 100) * 0.35
        health_bar_ui.scale_x = (health / 100) * 0.35
        battery_bar_ui.scale_x = (flashlight_battery / 100) * 0.35
        
        hud_text_status.text = f"FLOOR {current_floor}  |  Aether Credits: {coins}"
        
        # Render Hotbar Display
        hotbar_str = "Hotbar: "
        for i, item in enumerate(inventory):
            if i == selected_slot:
                hotbar_str += f" ►[{i+1} {item}]◄ "
            else:
                hotbar_str += f" [{i+1} {item}] "
        hud_hotbar_display.text = hotbar_str
        
        # Render Quest Objectives
        objective_str = "OBJECTIVES:\n"
        objective_str += f"• Extract 3 Core Relics: {relics_collected}/3\n"
        objective_str += "• Power up descent elevator: " + ("READY" if elevator_unlocked else "LOCKED") + "\n"
        if repel_aura_time > 0:
            objective_str += f"• Protective repel aura active: {int(repel_aura_time)}s\n"
        quest_objective_hud.text = objective_str

        # Interaction Raycast / Distance Check
        closest_obj = None
        closest_dist = 3.0
        for ent in interactable_entities:
            dist = distance(fp_controller.position, ent.position)
            if dist < closest_dist and not getattr(ent, 'interacted', False):
                closest_obj = ent
                closest_dist = dist
                
        if closest_obj:
            hud_notification.text = f"[E] to Interact with: {closest_obj.label}"
            if held_keys['e']:
                execute_interaction(closest_obj)
        else:
            if hud_notification.text.startswith("[E]"):
                hud_notification.text = ""

        # Stalker Monster chasing algorithm
        nearest_stalker_dist = 99.0
        for stalker in monster_stalkers:
            dist = distance(fp_controller.position, stalker.position)
            nearest_stalker_dist = min(nearest_stalker_dist, dist)
            
            # Stealth rating diminishes aggro triggers
            stealth_factor = player_upgrades["stealth"]
            aggro_range = 14.0 - (stealth_factor * 1.5)
            
            # If repel aura is active, monster actively retreats!
            if repel_aura_time > 0:
                dir_away = (stalker.position - fp_controller.position).normalized()
                stalker.position += dir_away * stalker.speed * dt * 2
                stalker.look_at(fp_controller.position)
            # If player is not hidden and within sensory threshold, pursue!
            elif not player_is_hidden and dist < aggro_range:
                # Rotate toward player on ground plane
                stalker.look_at(fp_controller.position)
                stalker.rotation_x = 0
                stalker.rotation_z = 0
                
                # Move towards player
                dir_to_player = (fp_controller.position - stalker.position).normalized()
                stalker.position += dir_to_player * stalker.speed * dt
                
                # Slowly deplete sanity when stalked
                sanity = max(0, sanity - dt * 2.5)
            else:
                # Idle patrol/swivel
                stalker.rotation_y += dt * 30

            # Collision / Capture check
            if dist < 1.4 and repel_aura_time <= 0:
                execute_jumpscare()

        # Dynamic proximity static interface noise
        if nearest_stalker_dist < 10.0:
            static_level = (10.0 - nearest_stalker_dist) / 10.0
            static_screen_overlay.color = color.rgba(255, 0, 0, int(static_level * 180))
            camera.shake(duration=0.1, magnitude=static_level * 0.05)
        else:
            static_screen_overlay.color = color.rgba(0,0,0,0)

        # Sanity depletion in pitch-black conditions
        if not flashlight_active or flashlight_battery <= 0:
            sanity = max(0, sanity - dt * 4.0)
            
        if sanity <= 0:
            # Halls hallucination trigger gameover
            execute_jumpscare()

    # 2. HIGH-OCTANE SPEEDRUN escape mode loop
    elif current_state == GameState.SPEEDRUN:
        dt = time.dt
        
        # Audio conduction music pulse
        music_pulse_intensity = math.sin(time.time() * 7.5) * 0.5 + 0.5
        
        # Apply screen tearing color shifts
        flash_color_overlay.color = color.rgba(255, 0, 0, int(music_pulse_intensity * 80)) if music_pulse_intensity > 0.7 else color.rgba(0,0,0,0)
        
        # Speed dynamics matching music conductor curve
        cur_speed = speedrun_speed + (music_pulse_intensity * 12.0)
        speedrun_z += cur_speed * dt
        camera.z = speedrun_z
        
        # Reposition endless corridor blocks forward
        for block in world_mesh_entities:
            block.z = camera.z + 1000
            
        # Lateral movement controls
        if held_keys['a'] or held_keys['left arrow']:
            camera.x -= 16.0 * dt
        if held_keys['d'] or held_keys['right arrow']:
            camera.x += 16.0 * dt
        camera.x = clamp(camera.x, -4.5, 4.5)
        
        # Ducking C mechanical dodge
        is_ducking = held_keys['c'] or held_keys['down arrow']
        if is_ducking:
            camera.y = lerp(camera.y, 0.2, dt * 16.0)
        else:
            camera.y = lerp(camera.y, 1.2, dt * 16.0)
            
        # Spawn obstacles matching musical pulses
        if music_pulse_intensity > 0.72 and random.random() < dt * 4.5:
            if not any(abs(obs.z - (camera.z + 160)) < 15 for obs in speedrun_obstacles):
                trigger_speedrun_obstacle()
                
        # Handle active speedrun obstacles
        stamina_drain = False
        for obs in speedrun_obstacles[:]:
            if obs.z < camera.z - 6:
                destroy(obs)
                speedrun_obstacles.remove(obs)
                continue
                
            dx = abs(camera.x - obs.x)
            dz = abs(camera.z - obs.z)
            
            if dx < 1.6 and dz < 1.6:
                if obs.obs_type == "hurdle":
                    execute_jumpscare()
                elif obs.obs_type == "pipe" and not is_ducking:
                    execute_jumpscare()
                elif obs.obs_type == "sludge":
                    stamina = max(0, stamina - dt * 60)
                    stamina_drain = True
                    
        # Update stamina bars
        stamina_bar_ui.color = color.red if stamina_drain else color.green
        if not stamina_drain:
            stamina = min(100, stamina + dt * 18)
        stamina_bar_ui.scale_x = (stamina / 100) * 0.35
        
        if stamina <= 0:
            execute_jumpscare()
            
        # Identity Crisis fast color/form switching triggers
        if time.time() - last_form_switch > 0.65:
            last_form_switch = time.time()
            forms = [("RED", color.red), ("GREEN", color.green), ("BLACK", color.dark_gray), ("BOYFRIEND", color.azure)]
            f_name, f_col = random.choice(forms)
            flash_color_overlay.color = color.rgba(f_col.R*255, f_col.G*255, f_col.B*255, 180)
            speedrun_form_label.enabled = True
            speedrun_form_label.text = f_name
            speedrun_form_label.color = f_col
            speedrun_form_label.rotation_z = random.randint(-12, 12)
            
        # Smooth form label updates
        flash_color_overlay.color = lerp(flash_color_overlay.color, color.rgba(0,0,0,0), dt * 4)
        speedrun_form_label.scale = lerp(speedrun_form_label.scale, (12, 12), dt * 8)
        if flash_color_overlay.color[3] < 0.15:
            speedrun_form_label.enabled = False
            
        hud_text_status.text = f"SPEEDRUN DISTANCE: {int(speedrun_z)}m"
        hud_hotbar_display.text = "RUN! Lanes: A / D | Duck: C"
        
        # Check 20-floor threshold escape length
        if speedrun_z > 2000:
            transition_to_victory()

    # 3. ANIMATING JUMPSCARE SHRIEK EFFECT
    elif current_state == GameState.JUMPSCARE:
        jumpscare_shriek_text.scale = (random.randint(7, 9), random.randint(7, 9))
        camera.rotation_z = random.randint(-15, 15)

def transition_to_victory():
    global current_state
    current_state = GameState.VICTORY
    hud_canvas.enabled = False
    victory_canvas.enabled = True
    fp_controller.enabled = False
    mouse.locked = False
    clear_all_geometry()

# --- HOTBAR CONSUMPTION ENGINE ---
def input(key):
    global selected_slot, flashlight_active, sanity, flashlight_battery, player_is_hidden
    
    if current_state == GameState.MAIN_MENU or current_state == GameState.GAME_OVER:
        return
        
    # Hotbar slot selection
    if key in ['1', '2', '3', '4', '5', '6', '7', '8']:
        idx = int(key) - 1
        if idx < len(inventory):
            selected_slot = idx
            item = inventory[selected_slot]
            horror_audio.play_click()
            
            # Using items from hotbar
            if item == "Sanity Pills":
                inventory.remove("Sanity Pills")
                sanity = min(100, sanity + 40)
                horror_audio.play_consume()
                show_hud_notification("💊 Consumed Sanity Pills (+40 Sanity)")
            elif item == "Battery Pack":
                inventory.remove("Battery Pack")
                flashlight_battery = min(100, flashlight_battery + 50)
                horror_audio.play_consume()
                show_hud_notification("🔋 Engaged spare Battery Pack (+50% flashlight charge)")
            elif item == "Adrenaline Shot":
                inventory.remove("Adrenaline Shot")
                sanity = min(100, sanity + 20)
                flashlight_battery = min(100, flashlight_battery + 20)
                horror_audio.play_consume()
                show_hud_notification("⚡ Injected Adrenaline Combat Shot! (+Speed Boost / Clarity)")

    # Flashlight toggle hotkey
    if key == 'f':
        if flashlight_battery > 0:
            flashlight_active = not flashlight_active
            player_flashlight.enabled = flashlight_active
            horror_audio.play_click()
        else:
            show_hud_notification("🔋 Flashlight dead! Find extra Battery Packs.")

if __name__ == '__main__':
    app.run()

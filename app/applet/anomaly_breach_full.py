from ursina import *
import random
import time
import math

# Initialize the Ursina application
app = Ursina()
window.title = 'Anomaly Breach: Identity Crisis (Python Edition)'
window.fullscreen = False

# --- Game State Management ---
class GameState:
    MENU = 0
    PLAYING = 1
    JUMPSCARE = 2
    GAMEOVER = 3

current_state = GameState.MENU

# --- UI: Main Menu ---
menu_parent = Entity(parent=camera.ui)
Text("ANOMALY BREACH", parent=menu_parent, y=0.3, scale=4, origin=(0,0), color=color.red)
Text("Identity Crisis - Python Edition", parent=menu_parent, y=0.2, scale=1.5, origin=(0,0), color=color.gray)

def start_game():
    global current_state, player_z, speed, obstacles, score, start_time, stamina
    current_state = GameState.PLAYING
    menu_parent.enabled = False
    game_over_parent.enabled = False
    player.position = (0, 1, 0)
    player_z = 0
    speed = 18
    score = 0
    stamina = 100
    start_time = time.time()
    
    for o in obstacles:
        destroy(o)
    obstacles.clear()
    hud.enabled = True

play_btn = Button(text="Start Speedrun", parent=menu_parent, y=0, scale=(0.3, 0.08), color=color.azure)
play_btn.on_click = start_game

# --- UI: Game Over ---
game_over_parent = Entity(parent=camera.ui, enabled=False)
Text("YOU WERE ASSIMILATED", parent=game_over_parent, y=0.1, scale=3, origin=(0,0), color=color.red)
retry_btn = Button(text="Retry Run", parent=game_over_parent, y=-0.1, scale=(0.3, 0.08), color=color.dark_gray)
retry_btn.on_click = start_game

# --- UI: HUD ---
hud = Entity(parent=camera.ui, enabled=False)
score_text = Text("Score: 0", parent=hud, position=(-0.8, 0.45), scale=2, color=color.white)
Text("Stamina:", parent=hud, position=(-0.8, 0.38), scale=1.5, color=color.gray)
stamina_bar = Entity(parent=hud, model='quad', color=color.green, scale=(0.3, 0.02), position=(-0.65, 0.37), origin=(-0.5, 0))

# --- Jumpscare Assets ---
jumpscare_img = Entity(parent=camera.ui, model='quad', color=color.red, scale=2, z=-5, enabled=False)
jumpscare_text = Text("GOTCHA", parent=camera.ui, scale=15, origin=(0,0), color=color.black, z=-6, enabled=False)
jumpscare_timer = 0

def trigger_jumpscare():
    global current_state, jumpscare_timer
    current_state = GameState.JUMPSCARE
    hud.enabled = False
    jumpscare_img.enabled = True
    jumpscare_text.enabled = True
    jumpscare_timer = time.time()
    
# --- World & Environment ---
scene.bg_color = color.black
DirectionalLight(y=2, z=3, shadows=True, color=color.dark_gray)
AmbientLight(color=color.rgb(10, 10, 15))

# Floor and Walls
floor = Entity(model='plane', scale=(30, 1, 1000), color=color.rgb(15, 15, 20), texture='white_cube', texture_scale=(30, 1000))
walls = [
    Entity(model='cube', scale=(1, 10, 1000), position=(-5, 5, 0), color=color.dark_gray, texture='white_cube', texture_scale=(1, 100)),
    Entity(model='cube', scale=(1, 10, 1000), position=(5, 5, 0), color=color.dark_gray, texture='white_cube', texture_scale=(1, 100))
]

player = Entity(model='cube', color=color.clear, position=(0, 1, 0))
camera.parent = player
camera.position = (0, 0.5, 0)

# --- Gameplay Variables ---
player_z = 0
speed = 15
target_x = 0
stamina = 100
is_ducking = False
obstacles = []
score = 0

# --- Identity Crisis (Plague Doctor) Variables ---
plague_forms = [color.red, color.green, color.dark_gray, color.azure]
form_names = ["RED", "GREEN", "BLACK", "BOYFRIEND"]
last_form_switch = 0
flash_overlay = Entity(parent=camera.ui, model='quad', scale=2, color=color.rgba(0,0,0,0), z=-1)
identity_text = Text(text="RED", parent=camera.ui, scale=10, origin=(0,0), color=color.red, z=-2, enabled=False)

def update():
    global current_state, player_z, speed, target_x, stamina, is_ducking, score, last_form_switch
    
    if current_state == GameState.MENU or current_state == GameState.GAMEOVER:
        return
        
    # Jumpscare Screen Logic
    if current_state == GameState.JUMPSCARE:
        jumpscare_img.color = color.rgb(random.randint(150, 255), 0, 0)
        jumpscare_text.scale = (random.randint(14, 16), random.randint(14, 16))
        if time.time() - jumpscare_timer > 1.5:
            jumpscare_img.enabled = False
            jumpscare_text.enabled = False
            current_state = GameState.GAMEOVER
            game_over_parent.enabled = True
        return

    # --- Playing State Logic ---
    dt = time.dt
    
    # Simulate Music Intensity (0.0 to 1.0 rhythmic pulsing)
    intensity = math.sin(time.time() * 6.0) * 0.5 + 0.5
    
    # 1. Forward Movement & Speed Scaling
    speed += dt * 0.2
    current_speed = speed + (intensity * 6)
    player_z += current_speed * dt
    player.z = player_z
    
    # Keep floor and walls moving with player to simulate endless corridor
    floor.z = player.z + 200
    for w in walls:
        w.z = player.z + 200
        
    score += int(current_speed * dt)
    score_text.text = f"Score: {score}"
    
    # 2. Player Controls (Lanes & Ducking)
    if held_keys['a'] or held_keys['left arrow']:
        target_x = -3
    elif held_keys['d'] or held_keys['right arrow']:
        target_x = 3
    else:
        target_x = 0
        
    player.x = lerp(player.x, target_x, dt * 10)
    
    is_ducking = held_keys['c'] or held_keys['down arrow']
    if is_ducking:
        camera.y = lerp(camera.y, -0.2, dt * 12)
    else:
        camera.y = lerp(camera.y, 0.7, dt * 10)
        
    # 3. Dynamic Obstacle Spawning
    if intensity > 0.65 and random.random() < dt * 2.5:
        spawn_z = player.z + 150
        
        # Ensure no overlapping obstacles
        if not any(abs(o.z - spawn_z) < 12 for o in obstacles):
            lane = random.choice([-3, 0, 3])
            r = random.random()
            
            if r < 0.4:
                # Hurdle - Must Dodge Left/Right
                obs = Entity(model='cube', color=color.rgb(60, 70, 90), scale=(2.5, 1.5, 1), position=(lane, 0.75, spawn_z))
                obs.obs_type = 'hurdle'
            elif r < 0.8:
                # Pipe - Must Duck
                obs = Entity(model='cube', color=color.light_gray, scale=(2.5, 0.5, 1), position=(lane, 1.8, spawn_z))
                obs.obs_type = 'pipe'
            else:
                # Sludge - Slows you down
                obs = Entity(model='plane', color=color.black, scale=(3, 0.1, 5), position=(lane, 0.01, spawn_z))
                obs.obs_type = 'sludge'
                
            obstacles.append(obs)

    # 4. Collision Detection & Cleanup
    stamina_drain = False
    for obs in obstacles[:]:
        if obs.z < player.z - 5:
            destroy(obs)
            obstacles.remove(obs)
            continue
            
        # Basic Hitbox checking
        dx = abs(player.x - obs.x)
        dz = abs(player.z - obs.z)
        
        if dx < 1.5 and dz < 1.2:
            if obs.obs_type == 'hurdle':
                trigger_jumpscare()
            elif obs.obs_type == 'pipe' and not is_ducking:
                trigger_jumpscare()
            elif obs.obs_type == 'sludge':
                stamina -= 40 * dt
                stamina_drain = True
                
    # Handle Stamina
    if stamina_drain:
        stamina_bar.color = color.red
    else:
        stamina_bar.color = color.green
        stamina = min(100, stamina + 15 * dt)
        
    stamina_bar.scale_x = max(0, stamina / 100 * 0.3)
    
    if stamina <= 0:
        trigger_jumpscare()

    # 5. Identity Crisis Plague Doctor Visuals
    # Switch forms rhythmically
    if time.time() - last_form_switch > 0.75:
        last_form_switch = time.time()
        form_idx = random.randint(0, len(plague_forms) - 1)
        
        # Screen pulse
        flash_overlay.color = color.rgba(0, 0, 0, 220)
        identity_text.enabled = True
        identity_text.text = form_names[form_idx]
        identity_text.color = plague_forms[form_idx]
        
        # Randomize UI rotation slightly for chaos
        identity_text.rotation_z = random.randint(-15, 15)

    # Fade out flash overlay
    flash_overlay.color = lerp(flash_overlay.color, color.rgba(0, 0, 0, 0), dt * 5)
    # Expand text dynamically
    identity_text.scale = lerp(identity_text.scale, (12, 12), dt * 8)
    
    if flash_overlay.color[3] < 0.1:
        identity_text.enabled = False

if __name__ == '__main__':
    app.run()

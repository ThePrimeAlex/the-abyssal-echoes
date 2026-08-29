# python_speedrun.py
# To run this locally on your machine, you will need to install the Ursina engine:
# pip install ursina
# 
# This script demonstrates the 3D music-reactive runner and "Plague Doctor" Identity Crisis logic in Python.

from ursina import *
import random
import time

app = Ursina()

# --- Setup Scene ---
scene.bg_color = color.black
DirectionalLight(y=2, z=3, shadows=True, color=color.dark_gray)
AmbientLight(color=color.rgb(20, 20, 20))

# --- Player & Camera ---
player = Entity(model='cube', color=color.clear, position=(0, 1, 0))
camera.parent = player
camera.position = (0, 0.5, 0)
camera.fov = 90

# --- Environment ---
floor = Entity(model='plane', scale=(20, 1, 1000), color=color.rgb(10, 10, 15), texture='white_cube', texture_scale=(20, 1000), collider='box')

# --- Audio & Music Reactivity ---
# In a real scenario, you would load the VS Impostor V4 song here.
try:
    music = Audio('plague_doctor_song.mp3', loop=True, autoplay=True)
except:
    music = None

def get_music_intensity():
    # Placeholder for actual audio analysis (e.g., using librosa or pyaudio).
    # Here we simulate intensity pulsing over time.
    return (math.sin(time.time() * 5) * 0.5 + 0.5)

# --- Game State ---
speed = 20
obstacles = []
plague_forms = [color.red, color.green, color.dark_gray, color.azure]
current_form_index = 0
last_form_switch = time.time()

# UI Elements for Identity Crisis
flash_overlay = Entity(parent=camera.ui, model='quad', scale=2, color=color.rgba(0,0,0,0), z=-1)
identity_text = Text(text="RED", parent=camera.ui, scale=10, origin=(0,0), color=color.red, z=-2, enabled=False)

def update():
    global speed, last_form_switch, current_form_index

    intensity = get_music_intensity()
    
    # 1. Forward Movement
    # Music intensity slightly increases speed
    current_speed = speed + (intensity * 10)
    player.z += current_speed * time.dt
    
    # Move floor to create endless effect
    floor.z = player.z + 200

    # 2. Controls (Left / Right / Duck)
    if held_keys['a'] or held_keys['left arrow']:
        player.x -= 10 * time.dt
    if held_keys['d'] or held_keys['right arrow']:
        player.x += 10 * time.dt
    player.x = clamp(player.x, -5, 5)

    if held_keys['c'] or held_keys['down arrow']:
        camera.y = lerp(camera.y, -0.5, time.dt * 10)
    else:
        camera.y = lerp(camera.y, 0.5, time.dt * 10)

    # 3. Dynamic Obstacle Spawning based on Music Intensity
    if intensity > 0.7 and random.random() < time.dt * 2:
        spawn_z = player.z + 100
        lane = random.choice([-3, 0, 3])
        obs_type = random.random()
        
        if obs_type < 0.5:
            # Low Hurdle
            obs = Entity(model='cube', color=color.gray, scale=(2, 1, 1), position=(lane, 0.5, spawn_z), collider='box')
        else:
            # High Pipe (Need to duck)
            obs = Entity(model='cube', color=color.light_gray, scale=(2, 0.5, 1), position=(lane, 1.5, spawn_z), collider='box')
        
        obstacles.append(obs)

    # 4. Identity Crisis Logic (Plague Doctor)
    if time.time() - last_form_switch > 0.75:
        last_form_switch = time.time()
        current_form_index = random.randint(0, len(plague_forms) - 1)
        
        # Screen flash effect
        flash_overlay.color = color.rgba(0, 0, 0, 200)
        identity_text.enabled = True
        
        form_names = ["RED", "GREEN", "BLACK", "BOYFRIEND"]
        identity_text.text = form_names[current_form_index]
        identity_text.color = plague_forms[current_form_index]

    # Fade out flash overlay & pulse text
    flash_overlay.color = lerp(flash_overlay.color, color.rgba(0, 0, 0, 0), time.dt * 5)
    identity_text.scale = lerp(identity_text.scale, (8, 8), time.dt * 10)
    if flash_overlay.color[3] < 0.1:
        identity_text.enabled = False

    # 5. Cleanup past obstacles
    for obs in obstacles[:]:
        if obs.z < player.z - 10:
            destroy(obs)
            obstacles.remove(obs)

app.run()

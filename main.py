#!/usr/bin/env python3
"""
===================================================================
 ABYSSAL ECHOES: THE DEPTHS BELOW - PYTHON EDITION FOR VS CODE
===================================================================
 You can play this game directly in Python using Visual Studio Code!

 Usage:
   1. Install Pygame (optional, for native Pygame Window mode):
      pip install pygame

   2. Run in VS Code:
      python main.py

===================================================================
"""

import sys
import os
import math
import random
import time
import webbrowser
import http.server
import socketserver
import threading

def run_web_server(port=3000):
    """Fallback web launcher if user prefers running web server via Python."""
    handler = http.server.SimpleHTTPRequestHandler
    print(f"\n[+] Starting Python Web Game Server on http://localhost:{port}")
    print("[+] Press Ctrl+C in VS Code to stop the server.")
    
    # Open browser automatically
    webbrowser.open(f"http://localhost:{port}")
    
    with socketserver.TCPServer(("", port), handler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n[-] Web server stopped.")

def run_pygame_horror_game():
    """Native Python Pygame Horror Labyrinth Engine."""
    try:
        import pygame
    except ImportError:
        print("\n" + "="*60)
        print(" [!] Pygame library not found in Python environment!")
        print(" [!] Installing pygame... (or run 'pip install pygame' in VS Code terminal)")
        print("="*60 + "\n")
        try:
            import subprocess
            subprocess.check_call([sys.executable, "-m", "pip", "install", "pygame"])
            import pygame
        except Exception as e:
            print(f"[-] Could not auto-install pygame ({e}). Launching Web Browser Mode instead...")
            run_web_server()
            return

    # Initialize Pygame & Audio Mixer
    pygame.init()
    pygame.mixer.init()

    # Window Constants
    WIDTH, HEIGHT = 960, 640
    screen = pygame.display.set_mode((WIDTH, HEIGHT))
    pygame.display.set_caption("Abyssal Echoes: The Depths Below - Python VS Code Edition")
    clock = pygame.time.Clock()

    # Colors
    BLACK = (5, 5, 8)
    DARK_RED = (120, 10, 10)
    BLOOD_RED = (220, 20, 20)
    AMBER = (210, 180, 120)
    DARK_WALL = (30, 30, 40)
    FLOOR_COLOR = (15, 15, 20)
    GREEN = (40, 180, 80)
    WHITE = (255, 255, 255)

    # Map Grid (1 = Wall, 0 = Empty Corridor, 2 = Elevator/Exit, 3 = Item)
    GRID_SIZE = 16
    map_grid = [
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        [1,0,0,0,1,0,0,0,0,0,0,1,0,0,3,1],
        [1,0,1,0,1,0,1,1,1,1,0,1,0,1,0,1],
        [1,0,1,0,0,0,0,0,0,1,0,0,0,1,0,1],
        [1,0,1,1,1,1,0,1,0,1,1,1,0,1,0,1],
        [1,0,0,0,3,1,0,1,0,0,0,1,0,0,0,1],
        [1,1,1,0,1,1,0,1,1,1,0,1,1,1,0,1],
        [1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,1],
        [1,0,1,1,1,0,1,1,0,1,0,1,1,1,0,1],
        [1,0,0,0,1,0,0,1,0,0,0,1,0,0,0,1],
        [1,1,1,0,1,1,0,1,1,1,0,1,0,1,1,1],
        [1,0,0,0,0,0,0,0,0,1,0,0,0,0,3,1],
        [1,0,1,1,1,1,1,1,0,1,1,1,1,1,0,1],
        [1,0,0,3,0,0,0,1,0,0,0,0,0,1,2,1],
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ]

    # Player State
    px, py = 1.5, 1.5
    p_angle = 0.0
    p_health = 100.0
    p_sanity = 100.0
    p_battery = 100.0
    flashlight_on = True
    floor_level = 1
    items_found = 0
    font = pygame.font.SysFont("consolas", 18)
    large_font = pygame.font.SysFont("consolas", 36)

    # Monster Entities
    class Monster:
        def __init__(self, x, y, mtype):
            self.x = x
            self.y = y
            self.mtype = mtype
            self.active = True

    monsters = [
        Monster(5.5, 5.5, "SILENT LURKER"),
        Monster(11.5, 3.5, "BLIND STALKER"),
        Monster(8.5, 11.5, "SHADE OF DARKNESS"),
    ]

    running = True
    jumpscare_time = 0
    jumpscare_monster = ""

    print("\n[+] Abyssal Echoes Python Engine Initialized Successfully!")
    print("[+] Controls: WASD = Move | Left/Right Arrows or Mouse = Look | F = Flashlight | TAB/Esc = Exit")

    while running:
        dt = clock.tick(60) / 1000.0 # 60 FPS

        # Handle Events
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            elif event.type == pygame.KEYDOWN:
                if event.key == pygame.K_ESCAPE:
                    running = False
                elif event.key == pygame.K_f:
                    flashlight_on = not flashlight_on
                    print(f"[*] Flashlight toggled: {'ON' if flashlight_on else 'OFF'}")

        if jumpscare_time > 0:
            jumpscare_time -= dt
            screen.fill((139, 0, 0))
            txt = large_font.render(f"YOU WERE CONSUMED BY {jumpscare_monster}", True, WHITE)
            screen.blit(txt, (WIDTH // 2 - txt.get_width() // 2, HEIGHT // 2))
            pygame.display.flip()
            continue

        # Player Controls (WASD & Look)
        keys = pygame.key.get_pressed()
        rot_speed = 3.0 * dt
        move_speed = (5.0 if keys[pygame.K_LSHIFT] else 3.2) * dt

        if keys[pygame.K_LEFT] or keys[pygame.K_a]:
            p_angle -= rot_speed
        if keys[pygame.K_RIGHT] or keys[pygame.K_d]:
            p_angle += rot_speed

        dx = math.cos(p_angle) * move_speed
        dy = math.sin(p_angle) * move_speed

        if keys[pygame.K_w]:
            new_x = px + dx
            new_y = py + dy
            if map_grid[int(py)][int(new_x)] != 1:
                px = new_x
            if map_grid[int(new_y)][int(px)] != 1:
                py = new_y

        if keys[pygame.K_s]:
            new_x = px - dx
            new_y = py - dy
            if map_grid[int(py)][int(new_x)] != 1:
                px = new_x
            if map_grid[int(new_y)][int(px)] != 1:
                py = new_y

        # Battery drain
        if flashlight_on and p_battery > 0:
            p_battery = max(0, p_battery - 0.05)

        # Check pickup items / elevator
        curr_gx, curr_gy = int(px), int(py)
        if map_grid[curr_gy][curr_gx] == 3:
            items_found += 1
            p_battery = min(100, p_battery + 40)
            p_sanity = min(100, p_sanity + 25)
            map_grid[curr_gy][curr_gx] = 0
            print(f"[*] Picked up Supply Kit! Total: {items_found}")
        elif map_grid[curr_gy][curr_gx] == 2:
            floor_level += 1
            px, py = 1.5, 1.5
            print(f"[!] Descended to Floor {floor_level}!")

        # Clear Screen
        screen.fill(BLACK)

        # 3D Pseudo Raycasting Engine
        FOV = math.pi / 3
        NUM_RAYS = 120
        HALF_FOV = FOV / 2
        MAX_DEPTH = 16.0

        for r in range(NUM_RAYS):
            ray_angle = (p_angle - HALF_FOV) + (r / NUM_RAYS) * FOV
            distance = 0.0
            hit_wall = False

            cos_a = math.cos(ray_angle)
            sin_a = math.sin(ray_angle)

            while not hit_wall and distance < MAX_DEPTH:
                distance += 0.08
                test_x = int(px + cos_a * distance)
                test_y = int(py + sin_a * distance)

                if test_x < 0 or test_x >= GRID_SIZE or test_y < 0 or test_y >= GRID_SIZE:
                    hit_wall = True
                    distance = MAX_DEPTH
                elif map_grid[test_y][test_x] == 1:
                    hit_wall = True

            # Calculate slice height
            corrected_dist = distance * math.cos(ray_angle - p_angle)
            wall_h = min(HEIGHT, int(HEIGHT / (corrected_dist + 0.0001)))

            # Lighting / Flashlight Shading
            brightness = 1.0 - (corrected_dist / MAX_DEPTH)
            if not flashlight_on or p_battery <= 0:
                brightness *= 0.25

            r_col = int(DARK_WALL[0] * brightness)
            g_col = int(DARK_WALL[1] * brightness)
            b_col = int(DARK_WALL[2] * brightness)

            slice_w = WIDTH // NUM_RAYS + 1
            slice_x = r * (WIDTH // NUM_RAYS)
            slice_y = (HEIGHT // 2) - (wall_h // 2)

            pygame.draw.rect(screen, (r_col, g_col, b_col), (slice_x, slice_y, slice_w, wall_h))

        # Monster AI & Collision
        for m in monsters:
            mdist = math.hypot(px - m.x, py - m.y)
            if mdist < 12.0:
                # Move monster toward player
                mx_dir = (px - m.x) / mdist
                my_dir = (py - m.y) / mdist
                m.x += mx_dir * 1.5 * dt
                m.y += my_dir * 1.5 * dt

                # Sanity Drain
                p_sanity = max(0, p_sanity - (3.0 / mdist) * dt)

                # Contact attack / jumpscare
                if mdist < 0.6:
                    jumpscare_time = 2.5
                    jumpscare_monster = m.mtype
                    p_health -= 35
                    m.x, m.y = random.randint(2, 12), random.randint(2, 12)

        # Draw HUD / Status Bars
        pygame.draw.rect(screen, (20, 20, 25), (10, 10, 280, 120))
        pygame.draw.rect(screen, AMBER, (10, 10, 280, 120), 1)

        # Health Bar
        screen.blit(font.render(f"HEALTH: {int(p_health)}%", True, BLOOD_RED), (20, 20))
        pygame.draw.rect(screen, (80, 0, 0), (130, 22, 140, 12))
        pygame.draw.rect(screen, BLOOD_RED, (130, 22, int(1.4 * p_health), 12))

        # Sanity Bar
        screen.blit(font.render(f"SANITY: {int(p_sanity)}%", True, AMBER), (20, 45))
        pygame.draw.rect(screen, (50, 40, 20), (130, 47, 140, 12))
        pygame.draw.rect(screen, AMBER, (130, 47, int(1.4 * p_sanity), 12))

        # Battery Bar
        screen.blit(font.render(f"LIGHT:  {int(p_battery)}%", True, GREEN if flashlight_on else (100,100,100)), (20, 70))
        pygame.draw.rect(screen, (10, 50, 20), (130, 72, 140, 12))
        pygame.draw.rect(screen, GREEN, (130, 72, int(1.4 * p_battery), 12))

        screen.blit(font.render(f"FLOOR {floor_level} | KITS: {items_found}", True, WHITE), (20, 98))

        pygame.display.flip()

    pygame.quit()
    sys.exit()

if __name__ == "__main__":
    print("\n===================================================================")
    print(" ABYSSAL ECHOES: THE DEPTHS BELOW - PYTHON VS CODE LAUNCHER")
    print("===================================================================")
    if len(sys.argv) > 1 and sys.argv[1] == "--web":
        run_web_server()
    else:
        run_pygame_horror_game()

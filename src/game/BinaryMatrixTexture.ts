import * as THREE from 'three';

export type MatrixAlertMode = 'green' | 'yellow' | 'red';

export class BinaryMatrixTexture {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  public texture: THREE.CanvasTexture;

  constructor(width = 512, height = 512) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d')!;

    this.renderDetailedHorrorWall(width, height);

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.wrapS = THREE.RepeatWrapping;
    this.texture.wrapT = THREE.RepeatWrapping;
    this.texture.repeat.set(1, 1);
  }

  private renderDetailedHorrorWall(w: number, h: number) {
    // Base dark weathered concrete background
    this.ctx.fillStyle = '#181b20';
    this.ctx.fillRect(0, 0, w, h);

    // Weathered Noise Texture & Concrete Mottling
    const imgData = this.ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 28;
      data[i] = Math.max(10, Math.min(60, data[i] + noise));
      data[i + 1] = Math.max(12, Math.min(62, data[i + 1] + noise * 0.9));
      data[i + 2] = Math.max(15, Math.min(68, data[i + 2] + noise * 0.8));
    }
    this.ctx.putImageData(imgData, 0, 0);

    // Brick / Block Mortar Lines
    this.ctx.strokeStyle = '#0f1115';
    this.ctx.lineWidth = 3;
    const rowHeight = 32;
    for (let y = 0; y < h; y += rowHeight) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(w, y);
      this.ctx.stroke();

      const offsetX = ((y / rowHeight) % 2) * 64;
      for (let x = offsetX; x < w; x += 128) {
        this.ctx.beginPath();
        this.ctx.moveTo(x, y);
        this.ctx.lineTo(x, y + rowHeight);
        this.ctx.stroke();
      }
    }

    // Dark Damp Water / Sludge Drips from ceiling edge
    this.ctx.fillStyle = '#0a0d10';
    for (let x = 0; x < w; x += 16 + Math.random() * 32) {
      const dripLength = 40 + Math.random() * 180;
      const dripWidth = 3 + Math.random() * 8;
      this.ctx.fillRect(x, 0, dripWidth, dripLength);
    }

    // Atmospheric Dark Blood / Rust Smears
    this.ctx.fillStyle = '#450a0a';
    for (let b = 0; b < 3; b++) {
      const bx = Math.random() * w;
      const by = Math.random() * h;
      const radius = 25 + Math.random() * 45;
      const grad = this.ctx.createRadialGradient(bx, by, 5, bx, by, radius);
      grad.addColorStop(0, 'rgba(127, 29, 29, 0.45)');
      grad.addColorStop(0.6, 'rgba(69, 10, 10, 0.25)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      this.ctx.fillStyle = grad;
      this.ctx.beginPath();
      this.ctx.arc(bx, by, radius, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Fine Spiderweb Cracks
    this.ctx.strokeStyle = '#050508';
    this.ctx.lineWidth = 1.5;
    for (let c = 0; c < 4; c++) {
      let cx = Math.random() * w;
      let cy = Math.random() * h;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += (Math.random() - 0.5) * 50;
        cy += (Math.random() - 0.5) * 50;
        this.ctx.lineTo(cx, cy);
      }
      this.ctx.stroke();
    }

    // Vignette Border Shadows
    const vignette = this.ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.7);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.75)');
    this.ctx.fillStyle = vignette;
    this.ctx.fillRect(0, 0, w, h);
  }

  public update(mode: MatrixAlertMode = 'green'): THREE.CanvasTexture {
    // Wall texture remains stable and non-dizzying
    return this.texture;
  }

  public dispose() {
    this.texture.dispose();
  }
}


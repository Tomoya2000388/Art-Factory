// ParticleTrail
// 粒子が見えない「流れ」に乗って漂うスケッチ
//
// 操作
//   マウスを押す : その場所を中心に渦を巻く
//   c            : 色を切り替える
//   r            : 連番画像の書き出しを開始 / 停止（frames フォルダに保存）
//   スペース     : 最初からやり直す

// ===== ここの数字を変えて遊んでください =====
int   COUNT       = 50;      // 粒子の数
float FLOW_SCALE  = 0.0025;  // 流れの細かさ（大きいほど細かくうねる）
float FLOW_CHANGE = 0.003;   // 流れが変化する速さ
float MAX_SPEED   = 3.0;     // 粒子の最高速度
float TRAIL_SEC   = 1.0;     // 線が消えるまでの時間（秒）
float SWIRL_SIZE  = 350;     // マウスの渦の大きさ
float LIFE_SEC    = 5;       // 粒子の寿命の上限（秒）
// ==========================================

Particle[] particles;
int palette = 0;
boolean recording = false;

void setup() {
  size(1280, 720, P2D);
  frameRate(60);
  particles = new Particle[COUNT];
  for (int i = 0; i < COUNT; i++) {
    particles[i] = new Particle();
  }
}

void draw() {
  background(0);
  blendMode(ADD);
  strokeCap(SQUARE);
  strokeWeight(1.5);
  for (Particle p : particles) {
    p.update();
    p.display();
  }

  if (recording) {
    saveFrame("frames/frame_#####.png");
  }
}

void keyPressed() {
  if (key == 'c') palette = (palette + 1) % 3;
  if (key == ' ') for (Particle p : particles) p.reset();
  if (key == 'r') {
    recording = !recording;
    println(recording ? "書き出し開始" : "書き出し停止");
  }
}

class Particle {
  float x, y, vx, vy;
  int life, count, dead;
  int len = max(2, int(TRAIL_SEC * 60));
  float[] hx = new float[len];
  float[] hy = new float[len];

  Particle() {
    reset();
  }

  void reset() {
    x = random(width);
    y = random(height);
    vx = vy = 0;
    life = int(random(0.2, 1) * LIFE_SEC * 60);
    count = 0;
    dead = 0;
  }

  void update() {
    // 寿命が来たら止まり、線が消えきってから生まれ直す
    if (life <= 0 || x < 0 || x > width || y < 0 || y > height) {
      dead++;
      if (dead >= len) reset();
      return;
    }
    life--;

    // ノイズから、その場所の流れの向きを決める
    float angle = noise(x * FLOW_SCALE, y * FLOW_SCALE, frameCount * FLOW_CHANGE) * TWO_PI * 2;
    vx += cos(angle) * 0.15;
    vy += sin(angle) * 0.15;

    // マウスを押している間は、中心に引かれながら回る
    if (mousePressed) {
      float dx = mouseX - x;
      float dy = mouseY - y;
      float d = sqrt(dx * dx + dy * dy);
      if (d > 1 && d < SWIRL_SIZE) {
        float power = 1 - d / SWIRL_SIZE;
        vx += (dx / d * 0.4 - dy / d * 0.6) * power;
        vy += (dy / d * 0.4 + dx / d * 0.6) * power;
      }
    }

    // 速くなりすぎないように抑える
    float speed = sqrt(vx * vx + vy * vy);
    if (speed > MAX_SPEED) {
      vx *= MAX_SPEED / speed;
      vy *= MAX_SPEED / speed;
    }

    x += vx;
    y += vy;

    // 通った場所を覚えておく
    hx[count % len] = x;
    hy[count % len] = y;
    count++;
  }

  void display() {
    // 新しい線は明るく、古い線ほど薄く描く
    for (int k = 0; k < len - 1 - dead; k++) {
      int a = count - 1 - k;
      if (a < 1) break;
      float fade = 1 - float(k + dead) / (len - 1);
      setColor(hx[a % len] / width, 220 * fade);
      line(hx[a % len], hy[a % len], hx[(a - 1) % len], hy[(a - 1) % len]);
    }
  }

  void setColor(float t, float alpha) {
    if (palette == 0) {
      stroke(lerp(20, 120, t), lerp(120, 50, t), 255, alpha);
    } else if (palette == 1) {
      stroke(255, lerp(60, 170, t), 30, alpha);
    } else {
      stroke(200, 220, 255, alpha);
    }
  }
}

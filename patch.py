def sub(f,a,b):
    s=open(f).read();assert a in s,(f,a);open(f,'w').write(s.replace(a,b,1))
g='src/game.ts'
sub(g,"import { Dog } from './dog';","import { Dog } from './dog';\nimport { Police } from './police';")
sub(g,"  private dog: Dog;","  private dog: Dog;\n  private police: Police;\n  private tilt = new THREE.Vector2();")
sub(g,"    void this.dog.load();","    this.police = new Police(this.scene);\n    window.addEventListener('pointermove', (e) => this.tilt.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5));\n    void this.dog.load();")
sub(g,"      this.dog.reset();","      this.dog.reset();\n      this.police.hide();")
sub(g,"this.stumbleT > 0); // chases for the 5 s after a stumble","this.stumbleT > 0); // chases for the 5 s after a stumble\n      this.police.chase(dt, this.player.x, this.player.floorY < 0.05 && this.player.hover <= 0, this.stumbleT > 0);")
sub(g,"      this.player.update(dt, 0);\n    }\n    this.updateCamera","      this.player.update(dt, 0);\n      this.police.menu(dt);\n      this.dog.menu(dt);\n    }\n    this.updateCamera")
sub(g,"      } // close:","      }\n      // 3D parallax: the view follows the finger, with a slow breathing sway\n      pos.x += this.tilt.x * 0.7 + Math.sin(performance.now() / 2600) * 0.08;\n      pos.y -= this.tilt.y * 0.35;\n      // close:")
d='src/dog.ts'
sub(d,"  /** `chasing` =","""  /** Menu: the dog stands beside the runner (Idle clip). */
  menu(dt: number) {
    if (!this.mixer || !this.idle) return;
    if (!this.idle.isRunning()) { this.mixer.stopAllAction(); this.idle.play(); }
    this.root.visible = true;
    this.root.position.set(0.95, C.FLOOR_Y, 0.35);
    this.root.rotation.y = -0.5 + Math.PI; // the model is already turned by PI: face the camera
    this.mixer.update(dt);
  }

  /** `chasing` =""")
sub(d,"  private loading = false;","  private idle?: THREE.AnimationAction;\n  private loading = false;")
sub(d,"      this.run.play();","      const idle = THREE.AnimationClip.findByName(gltf.animations, 'Idle');\n      if (idle) this.idle = mixer.clipAction(idle);")
sub(d,"  reset() {","  reset() {\n    this.root.rotation.y = 0;")
sub(d,"    this.run.timeScale","    if (!this.run.isRunning()) { this.mixer.stopAllAction(); this.run.play(); }\n    this.run.timeScale")
h='index.html'
sub(h,"</head>","""<style>/* v29 menu: 3D glass */
#menu .btn:not(.play){transform:perspective(500px) rotateY(-16deg);background:linear-gradient(160deg,#3f8dffee,#14296fee);border:1px solid #9fe6ff;box-shadow:inset 0 2px 0 #fff6,0 6px 0 #081440,0 12px 22px #0008,0 0 16px #36c8ff55}
#menu .btn:not(.play):active{transform:perspective(500px) rotateY(0) translateY(4px)}
#menu .play{animation:pulse29 1.8s ease-in-out infinite}
@keyframes pulse29{50%{scale:1.06;filter:brightness(1.15) drop-shadow(0 0 14px #6f8)}}
#build-ver,#overWhy{display:none}
@media (prefers-reduced-motion:reduce){#menu .play{animation:none}}</style>
</head>""")

import './style.css'
import Phaser, { Physics, Scene } from 'phaser';

 const sizes={
  width:500,
  height:500,
 }

 let speedDown = 300
 let basketSpeed = 300

 class GameScene extends Phaser.Scene{
  constructor(){
    super("scene-game");
    this.players = {}
    this.targets = {}
    this.score = 0
    this.lastSpeedThreshold = 0

    // taunt / miss tracking
    this.missedCount = 0
    this.missedThreshold = 3
    this.tauntMessages = [
      "Ouch — nice try... not.",
      "Maybe aim next time?",
      "Are you playing with your feet?",
      "Practice makes perfect... eventually.",
      "Don't worry, the basket is probably offended."
    ]
    this.tauntCooldown = false
    this.messageDisplaying = false

    // congratulations tracking
    this.catchCount = 0
    this.catchThreshold = 10
    this.congratsMessages = [
      "Wow, you caught 10! Want a medal?",
      "Look at you go... slowly.",
      "Your parents must be so proud.",
      "You're getting better... maybe.",
      "10 in a row! New record!",
      "Is this your superpower?",
      "Don't let it go to your head."
    ]
  }

  preload(){
    this.load.image("bg","/assets/bg.png")
    this.load.image("basket","/assets/basket.png")
    this.load.image("apple","/assets/apple.png")
    this.load.image("money", "/assets/money.png")
    this.load.image("logo","/assets/logo.png")
    this.load.audio("coin", "/assets/coin.mp3")
    this.load.audio("bgMusic", "/assets/bgMusic.mp3")
 }
  create(){
    this.add.image(0,0,"bg").setOrigin(0,0)
    
    // Add logo at upper right corner
    const logo = this.add.image(sizes.width -25, 25, "logo")
    logo.setScale(0.06)
    logo.setScrollFactor(0)
    logo.setDepth(100)
    
    this.basket = this.physics.add.image(sizes.width/2,sizes.height-50,"basket")
    this.basket.setCollideWorldBounds(true)
    this.cursors = this.input.keyboard.createCursorKeys()

    // play background music (loop)
    if (!this.bgMusic) {
      this.bgMusic = this.sound.add("bgMusic", { loop: true, volume: 0.5 })
      this.bgMusic.play()
    }

    this.physics.world.setBoundsCollision(true,true,true,true)
    // ensure physics debug visuals are hidden
    this.physics.world.drawDebug = false
    if (this.physics.world.debugGraphic) this.physics.world.debugGraphic.clear()

    this.input.keyboard.on("keydown-LEFT",()=>{
      this.basket.setVelocityX(-basketSpeed)
    })
    this.input.keyboard.on("keydown-RIGHT",()=>{
      this.basket.setVelocityX(basketSpeed)
    })
    this.input.keyboard.on("keyup-LEFT",()=>{
      if(this.cursors.right.isDown){
        return
      }
      this.basket.setVelocityX(0)
    })
    this.input.keyboard.on("keyup-RIGHT",()=>{
      if(this.cursors.left.isDown){
        return
      }
      this.basket.setVelocityX(0)
    })
    
    this.apples = this.physics.add.group()
    this.money = this.physics.add.group()
    this.physics.add.overlap(this.basket,this.apples,(basket,apple)=>{
      apple.destroy()
      this.sound.play("coin")
      this.score += 30
      this.catchCount++
      this.checkSpeedIncrease()
      this.checkCongrats()
      this.scoreText.setText("Score: " + this.score)
    })

    // Create scoreboard text
    this.scoreText = this.add.text(16, 16, "Score: 0", {
      fontSize: "32px",
      fill: "#ffffff",
      fontFamily: "Georgia",
      fontStyle: "bold",
      backgroundColor: "#000000",
      padding: { x: 10, y: 5 }
    })
    this.scoreText.setScrollFactor(0)

    // prepare taunt text (hidden until needed) — smaller and kept inside game bounds
    this.tauntText = this.add.text(sizes.width/2, sizes.height * 0.15, "", {
      fontSize: "14px",
      fill: "#ffffff",
      backgroundColor: "#000000",
      padding: { x: 8, y: 6 },
      fontFamily: "Georgia",
      fontStyle: "italic",
      wordWrap: { width: sizes.width - 40, useAdvancedWrap: true }
    }).setOrigin(0.5, 0).setDepth(1000).setScrollFactor(0).setVisible(false)

    // prepare congrats text (hidden until needed)
    this.congratsText = this.add.text(sizes.width/2, sizes.height * 0.25, "", {
      fontSize: "16px",
      fill: "#FFD700",
      backgroundColor: "#000000",
      padding: { x: 10, y: 8 },
      fontFamily: "Georgia",
      fontStyle: "bold",
      wordWrap: { width: sizes.width - 40, useAdvancedWrap: true }
    }).setOrigin(0.5, 0).setDepth(1000).setScrollFactor(0).setVisible(false)
  }

  showTaunt(){
    if(this.tauntCooldown || this.messageDisplaying) return
    this.missedCount = 0
    this.tauntCooldown = true
    this.messageDisplaying = true
    const msg = this.tauntMessages[Phaser.Math.Between(0, this.tauntMessages.length - 1)]
    this.tauntText.setText(msg).setAlpha(0).setVisible(true)
    this.tweens.add({
      targets: this.tauntText,
      alpha: 1,
      duration: 200,
      onComplete: ()=> {
        this.time.delayedCall(1100, ()=> {
          this.tweens.add({
            targets: this.tauntText,
            alpha: 0,
            duration: 300,
            onComplete: ()=> {
              this.tauntText.setVisible(false)
              this.tauntCooldown = false
              this.messageDisplaying = false
              // gap time before next message can show
              this.time.delayedCall(800, ()=> {})
            }
          })
        })
      }
    })
  }

  checkCongrats(){
    if(this.catchCount >= this.catchThreshold && !this.messageDisplaying){
      this.showCongrats()
    }
  }

  showCongrats(){
    if(this.messageDisplaying) return
    this.catchCount = 0
    this.messageDisplaying = true
    const msg = this.congratsMessages[Phaser.Math.Between(0, this.congratsMessages.length - 1)]
    this.congratsText.setText(msg).setAlpha(0).setVisible(true)
    this.tweens.add({
      targets: this.congratsText,
      alpha: 1,
      duration: 200,
      onComplete: ()=> {
        this.time.delayedCall(1200, ()=> {
          this.tweens.add({
            targets: this.congratsText,
            alpha: 0,
            duration: 300,
            onComplete: ()=> {
              this.congratsText.setVisible(false)
              this.messageDisplaying = false
              // gap time before next message can show
              this.time.delayedCall(800, ()=> {})
            }
          })
        })
      }
    })
  }

  checkSpeedIncrease(){
    if(this.score >= this.lastSpeedThreshold + 100){
      speedDown += 50
      this.lastSpeedThreshold += 100
      // increase player (basket) speed by 1.5% each threshold
      basketSpeed *= 1.015
      console.log("Speed increased to: " + speedDown)
      console.log("Basket speed increased to: " + basketSpeed.toFixed(2))
    }
  }

  update(){

    if(this.cursors.left.isDown){
      this.basket.setVelocityX(-basketSpeed)
    }else if(this.cursors.right.isDown){
      this.basket.setVelocityX(basketSpeed)
    }else{
      this.basket.setVelocityX(0)
    }  
   
    if(Phaser.Math.Between(1,100)<2){
      const x = Phaser.Math.Between(25,sizes.width-25)
      const apple = this.apples.create(x,0,"apple")
      apple.setVelocityY(0)
      apple.setCollideWorldBounds(false)
      apple.body.setAllowGravity(true)
      
      // add multiple random direction changes mid-air
      const changeDirectionMultipleTimes = () => {
        const sway = Phaser.Math.Between(-200, 200)
        const duration = Phaser.Math.Between(600, 1200)
        
        this.tweens.add({
          targets: apple,
          velocityX: sway,
          duration: duration,
          ease: 'Sine.easeInOut',
          onComplete: () => {
            if(apple.active){
              changeDirectionMultipleTimes()
            }
          }
        })
      }
      changeDirectionMultipleTimes()
      
      this.time.delayedCall(5000,()=>{
        if(apple.active){
          apple.destroy()
          this.score = Math.max(0, this.score - 10)
          this.scoreText.setText("Score: " + this.score)

          // track miss and maybe taunt
          this.missedCount++
          if(this.missedCount >= this.missedThreshold){
            this.showTaunt()
          }
        }
      })
    }

    // Check if apples fall below the screen
    this.apples.children.entries.forEach(apple => {
      if(apple.y > sizes.height){
        apple.destroy()
        this.score = Math.max(0, this.score - 10)
        this.scoreText.setText("Score: " + this.score)

        // track miss and maybe taunt
        this.missedCount++
        if(this.missedCount >= this.missedThreshold){
          this.showTaunt()
        }
      }
    })
  }
}

const config = {
  type:Phaser.WEBGL,
  width:sizes.width,
  height:sizes.height,
  canvas:gameCanvas,
  physics:{
    default:"arcade",
    arcade:{gravity:{y:300},debug:false}
  },
  scene:[GameScene]
}
const game = new Phaser.Game(config);

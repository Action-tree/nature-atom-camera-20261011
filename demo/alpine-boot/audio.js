export const CUES={
  lock:['metal','noise'],
  zipper:['zipper','noise'],
  wind:['noise'],
  rub:['rub','noise'],
  breath:['noise'],
  mountain:['rumble','dry-rustle']
};

export const HAPTICS={press:[12],release:[18],zipper:[8,24,8]};

export const audioCue=name=>CUES[name]||[];

export function haptic(name){
  const pattern=HAPTICS[name];
  if(pattern&&typeof navigator!=='undefined'&&navigator.vibrate)navigator.vibrate(pattern);
}

export class NatureAudio{
  constructor(){
    this.ctx=null;
    this.master=null;
    this.ambient=null;
    this.ambientGain=null;
    this.ambientFilter=null;
    this.on=false;
    this.muted=false;
  }

  async unlock(){
    try{
      if(!this.ctx){
        const AC=window.AudioContext||window.webkitAudioContext;
        if(!AC)return false;
        this.ctx=new AC();
        this.master=this.ctx.createGain();
        this.master.gain.value=.55;
        this.master.connect(this.ctx.destination);

        const ambient=this.noise(2);
        ambient.loop=true;
        this.ambientFilter=this.ctx.createBiquadFilter();
        this.ambientFilter.type='lowpass';
        this.ambientFilter.frequency.value=420;
        this.ambientGain=this.ctx.createGain();
        this.ambientGain.gain.value=0;
        ambient.connect(this.ambientFilter).connect(this.ambientGain).connect(this.master);
        ambient.start();
        this.ambient=ambient;
      }
      if(this.ctx.state==='suspended')await this.ctx.resume();
      this.on=!this.muted;
      if(this.master)this.master.gain.setTargetAtTime(this.on ? 0.55 : 0,this.ctx.currentTime,.02);
      return true;
    }catch{
      this.on=false;
      return false;
    }
  }

  setEnabled(on){
    this.muted=!on;
    this.on=on;
    if(this.master)this.master.gain.setTargetAtTime(on ? 0.55 : 0,this.ctx.currentTime,.02);
  }

  setMood(mood){
    if(!this.ctx)return;
    const settings={
      idle:[0,360],
      cold:[.035,320],
      zipper:[.06,520],
      hands:[.03,390],
      mountain:[.085,780]
    }[mood]||[0,360];
    this.ambientGain?.gain.setTargetAtTime(settings[0],this.ctx.currentTime,.35);
    this.ambientFilter?.frequency.setTargetAtTime(settings[1],this.ctx.currentTime,.5);
  }

  noise(duration=.4){
    const buffer=this.ctx.createBuffer(1,Math.ceil(this.ctx.sampleRate*duration),this.ctx.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const source=this.ctx.createBufferSource();
    source.buffer=buffer;
    return source;
  }

  burst({duration=.05,frequency=1200,q=1,volume=.1,type='bandpass',delay=0}){
    const now=this.ctx.currentTime+delay;
    const source=this.noise(duration);
    const filter=this.ctx.createBiquadFilter();
    filter.type=type;
    filter.frequency.value=frequency;
    filter.Q.value=q;
    const gain=this.ctx.createGain();
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(volume,now+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(now);
    source.stop(now+duration+.02);
  }

  play(name){
    if(!this.on||!this.ctx)return;
    if(name==='lock'){
      for(const frequency of [780,1320,1960]){
        const oscillator=this.ctx.createOscillator();
        const gain=this.ctx.createGain();
        const now=this.ctx.currentTime;
        oscillator.frequency.setValueAtTime(frequency,now);
        oscillator.frequency.exponentialRampToValueAtTime(frequency*.72,now+.18);
        gain.gain.setValueAtTime(.0001,now);
        gain.gain.exponentialRampToValueAtTime(.16,now+.006);
        gain.gain.exponentialRampToValueAtTime(.0001,now+.28);
        oscillator.connect(gain).connect(this.master);
        oscillator.start(now);
        oscillator.stop(now+.3);
      }
      this.burst({duration:.055,frequency:1800,q:.7,volume:.2,type:'highpass'});
      return;
    }

    if(name==='zipper'){
      for(let i=0;i<14;i++){
        this.burst({
          duration:.032,
          frequency:1700+i*95,
          q:5,
          volume:.085,
          delay:i*.036
        });
      }
      this.burst({duration:.42,frequency:1100,q:.8,volume:.045,type:'lowpass'});
      return;
    }

    if(name==='rub'){
      for(let i=0;i<6;i++){
        this.burst({duration:.09,frequency:620+i*45,q:1.2,volume:.075,delay:i*.07});
      }
      return;
    }

    if(name==='mountain'){
      const now=this.ctx.currentTime;
      const rumble=this.ctx.createOscillator();
      const rumbleGain=this.ctx.createGain();
      rumble.type='sine';
      rumble.frequency.setValueAtTime(58,now);
      rumble.frequency.exponentialRampToValueAtTime(39,now+1.25);
      rumbleGain.gain.setValueAtTime(.0001,now);
      rumbleGain.gain.exponentialRampToValueAtTime(.11,now+.08);
      rumbleGain.gain.exponentialRampToValueAtTime(.0001,now+1.3);
      rumble.connect(rumbleGain).connect(this.master);
      rumble.start(now);
      rumble.stop(now+1.32);
      for(let i=0;i<6;i++){
        this.burst({
          duration:.045,
          frequency:1250+i*230,
          q:.8,
          volume:.042,
          type:'highpass',
          delay:.04+i*.1
        });
      }
      return;
    }

    const duration=name==='wind'?1.4:.45;
    const source=this.noise(duration);
    const filter=this.ctx.createBiquadFilter();
    filter.type=name==='wind'?'lowpass':'bandpass';
    filter.frequency.value=name==='breath'?520:900;
    filter.Q.value=1;
    const gain=this.ctx.createGain();
    const now=this.ctx.currentTime;
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(name==='wind'?.18:name==='breath'?.13:.1,now+.04);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(now);
    source.stop(now+duration+.02);
  }
}

const {sin,cos,min,max,exp,PI}=Math,clip=x=>max(0,min(1,x));
export function mkDrift(W,H,seed=0,full=false,letter=false){
 const count=Math.ceil(W/2)+1;
 const depths=Float32Array.from({length:count},(_,i)=>{
  let x=i*2, u=x/W;
  if(letter)return H*Math.pow(clip(4*u*(1-u)),.42)*(.87+.13*sin(u*6+seed)+.08*cos(x*.66+seed));
  const env=full?1:Math.sqrt(clip(min(u,1-u)*10));
  return H*env*(.54+.14*sin(u*15+seed)+.12*cos(u*27+seed)+.065*sin(x*.075)+.039*sin(x*.18)+.025*sin(x*.43)+.014*cos(x*1.817)+.12*cos(u*PI*4))
 });
 const amt=new Float32Array(count).fill(1),base=new Float32Array(count),age=new Float32Array(count);
 const smooth=x=>{x=clip(x);return x*x*(3-2*x)};
 // Nearby points share a front. Early flurries, a fluffy middle, then the last hollows.
 const banks=Array.from({length:count},(_,i)=>{
  const a=i*.22+seed+.58*sin(i*.077+seed), b=i*.093-seed;
  const pocket=.5+.32*cos(a)+.18*sin(b);
  return [.28+.94*pocket,1.17+.75*(1-pocket)+.26*sin(b),2.18+.48*cos(b)+.26*sin(a),5.25+.38*sin(a*.6)]
 });
 let dust=[],dirty=false;
 const top=(i)=>depths[i]*amt[i];
 return {
  W,H,amt,get active(){return dirty||dust.length>0},
  wipe(x,y,r=32,dir=1,speed=.35,scatter=true){
   if(x < -r||x>W+r||y>r+12||y< -H-r*.5)return;
   for(let i=max(0,Math.floor((x-r)/2));i<min(count,Math.ceil((x+r)/2));i++){
    const dx=i*2-x,d=Math.abs(dx)/r;
    if(d>=1)continue;
    // Treat the hanging ice and the snow cap as one continuous brush target.
    const offset=letter?letter[i]:0;
    const distance=max(0,offset-depths[i]-y,y-offset-(letter?2:full?0:25));
    const m=clip((1-Math.hypot(d,distance/r))*3.6),prev=amt[i];
    if(m<=0)continue;
    const next=min(prev,1-smooth(m));
    if(next>=prev)continue;
    base[i]=amt[i]=next;age[i]=0;dirty=true;
    const removed=(prev-amt[i])*depths[i];
    if(!scatter||removed<=0)continue;
    // Emit by mass removed, not event count. A second pass over air has no spray.
    const mass=removed*(letter?.13+.05*speed:.045+.026*speed);
    for(let j=0,n=Math.floor(mass+Math.random());j<n&&dust.length<240;j++){
     const rnd=Math.random,kind=rnd(),mist=kind<.19,chunk=kind>.79;
     const side=(rnd()-.5)*2;
     const lift=full?1.1:1;
     dust.push({
      x:i*2+side*2,y:offset-depths[i]*(amt[i]+(prev-amt[i])*rnd()),
      vx:dir*(25+speed*141)*(.5+rnd()*.7)+side*(46+speed*58)+dx*.65,
      vy:-lift*(20+rnd()*(60+speed*85))+(chunk?31:0),
      age:0,life:mist?.55+rnd()*.37:chunk?.52+rnd()*.32:.74+rnd()*.48,
      drag:mist?5.2:chunk?1.6:3.4,gravity:mist?84:chunk?540:235,
      r:mist?5+rnd()*5:chunk?2+rnd()*1.65:.68+rnd()*1.25,
      variant:mist?5:Math.floor(rnd()*5),phase:rnd()*PI*2,spin:side*5
     })
    }
   }
  },
  step(dt){
   if(dirty){
    dirty=false;
    for(let i=0;i<count;i++){
     if(amt[i]>=1)continue;
     const t=age[i]+=dt,[a,b,c,end]=banks[i];
     const cover=.32*smooth((t-a)/1.68)+.43*smooth((t-b)/2.26)+.25*smooth((t-c)/(end-c));
     amt[i]=t>=end?1:base[i]+(1-base[i])*cover;
     if(amt[i]<1)dirty=true;
    }
   }
   let alive=0;
   for(const p of dust){
    p.age+=dt;
    if(p.age>=p.life||p.y>82)continue;
    const damp=exp(-p.drag*dt);
    p.vx=p.vx*damp+sin(p.phase+p.age*8)*28*(1-damp);
    p.vy=p.vy*damp+p.gravity*(1-damp)/p.drag;
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    dust[alive++]=p
   }
   dust.length=alive;
  },
  draw(c){
   c.save();
   if(letter){
    // A curved contact edge, a softly rounded crown and a narrow, cool contact shadow.
    const line=(start,end,inc,at)=>{
     for(let i=start;i!==end;i+=inc){
      const next=i+inc;
      c.quadraticCurveTo(2*i,at(i),2*i+inc,(at(i)+at(next))*.5)
     }
     c.lineTo(2*end,at(end))
    };
    const crest=i=>letter[i]-top(i), foot=i=>letter[i]+top(i)*(.26+.09*cos(i+seed));
    c.beginPath();c.moveTo(0,crest(0));line(0,count-1,1,crest);line(count-1,0,-1,foot);c.closePath();
    const tint=c.createLinearGradient(0,-H*.73,0,H*.52);
    tint.addColorStop(0,'#fff');tint.addColorStop(.52,'#f6fbff');tint.addColorStop(1,'#c8e0f5');
    c.fillStyle=tint;c.shadowColor='rgba(13,55,99,.33)';c.shadowBlur=2.4;c.shadowOffsetY=.9;
    c.fill();c.shadowColor='transparent';
   }else{
   c.beginPath();c.moveTo(0,0);
   for(let i=0;i<count;i++)c.lineTo(i*2,-top(i));
   for(let i=count-1;i>=0;i--)c.lineTo(i*2,max(0,min(top(i)*.32,4+2*cos(i*.14)+1.4*sin(i*.42))));
   c.closePath();
   const g=c.createLinearGradient(0,-H*.66,0,6);g.addColorStop(0,'#fff');g.addColorStop(.46,'#f2faff');g.addColorStop(.8,'#dbedff');g.addColorStop(1,'#b5d4f4');
   c.shadowColor='rgba(35,88,155,.42)';c.shadowBlur=6;c.shadowOffsetY=3;
   c.fillStyle=g;c.fill();c.shadowColor='transparent';
   c.strokeStyle='#fff';c.lineWidth=1.5;c.beginPath();
   for(let i=0;i<count;i++)if(top(i)>1)c.lineTo(i*2,-top(i));else c.moveTo(i*2,0);
   c.stroke();
   }
   for(let i=1;i<count-1;i++){
    // Land at the moving surface, spreading into a soft cap for a moment.
    if(amt[i]<1&&i%6===2&&depths[i]>2){
     const t=age[i],period=1.05+.24*sin(i*2.13), offset=banks[i][0]+.2+.15*sin(i*1.7);
     const cycle=(t-offset)/period,round=Math.floor(cycle+.76);
     const phase=cycle-round;
     const k=smooth(t/.3)*smooth((1-amt[i])*4.8);
     if(round>=0&&k>0){
      const v=clip(-phase/.76),s=i*3.4+round*1.7;
      const x=i*2+v*(6*sin(s+v*3)-5),y=(letter?letter[i]:0)-top(i)-v*(letter?22:40+10*cos(s));
      if(phase<=0)powder(c,x,y,1.65+.62*sin(s),i%5,k*smooth((1-v)*4),s+v);
      else{
       const f=phase/.24;
       c.save();c.translate(x,y);c.scale(1+f*1.8,1-f*.65);
       powder(c,0,0,2.4,i%5,k*(1-f));c.restore()
      }
     }
    }
    if(letter||top(i)<2)continue;
    let x=i*2,h=top(i);
    c.fillStyle=i%4?'#ffffffcf':'#88b7ea4d';c.beginPath();c.arc(x,-h*(.51+.51*cos(i*75.19)),.45+.72*(.5+.5*sin(i*81)),0,2*PI);c.fill();
    if(!letter&&!full&&i%17===5&&depths[i]>6&&i>12&&i<count-14){
     const growth=smooth((amt[i]-.38)/.62);
     if(!growth)continue;
     c.globalAlpha=growth;
     const l=(7+21*(.5+.5*sin(i*3.52)))*growth;
     const ice=c.createLinearGradient(x-4,0,x+4,0);ice.addColorStop(0,'#c7e7ff88');ice.addColorStop(.35,'#ffffffee');ice.addColorStop(.68,'#96c5f397');ice.addColorStop(1,'#fff');
     c.fillStyle=ice;c.beginPath();c.moveTo(x-4,0);c.quadraticCurveTo(x-1,4,x,l);c.quadraticCurveTo(x+2,6,x+4,0);c.fill();c.globalAlpha=1
    }
   }
   for(const p of dust){
    const u=p.age/p.life,mist=p.variant===5;
    const edge=clip(min(p.x+56,W+56-p.x,p.y+96,80-p.y)/18);
    const opacity=mist?.32*(1-u)**2:clip((1-u)*2.25);
    powder(c,p.x,p.y,p.r*(mist?1+u*1.5:1-u*.38),p.variant,edge*opacity,p.phase+p.spin*p.age)
   }
   c.restore()
  }
 }
}
// A handful of reusable feathered clumps. No strokes, graphic stars or hard circles.
const stamps=[];
function powder(c,x,y,r,variant,alpha,angle=0){
 if(alpha<.015||r<.08)return;
 let sprite=stamps[variant];
 if(!sprite){
  sprite=document.createElement('canvas');
  sprite.width=sprite.height=72;
  const g=sprite.getContext('2d');
  function soft(x,y,r,tone,peak,core){
   const a=g.createRadialGradient(x,y,0,x,y,r);
   for(const [stop,strength] of [[0,peak],[core,peak*.91],[core+.26,peak*.39],[1,0]])a.addColorStop(stop,'rgba('+tone+','+strength+')');
   g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r)
  }
  const blur=variant>4;
  soft(32,43,28,'56,52,48',blur?.13:.21,.09);
  soft(36,34,blur?26:17,'255,255,253',blur?.65:.97,blur?.08:.39);
  if(!blur)for(let j=0;j<6;j++){
   const v=variant*31+j*2.4;
   soft(36+cos(v)*(8+4*sin(j+variant)),34+sin(v)*9,6+3*sin(v), '255,255,255',.66,.21)
  }
  stamps[variant]=sprite;
 }
 c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;
 c.drawImage(sprite,-r*2.4,-r*2.4,r*4.8,r*4.8);c.restore()
}
export function mkSky(random=Math.random){
 const particles=Array.from({length:350},(_,i)=>({
  x:(i*.61803398875+random()*.027)%1,y:random(),phase:random()*6.283,
  z:i%12===0?.94+random()*.06:.12+random()*.77,variant:i%12===0?5:i%5
 }));
 return function draw(c,W,H,top,t,safe=[]){
  const n=min(350,max(76,Math.round(W*H/4100))),height=H-top+34;
  for(let i=0;i<n;i++){
   const f=particles[i],z=f.z,p=f.phase;
   const y=top-17+(height*f.y+t*(34+z*70)+3*sin(t*1.6+p)+9)%height;
   if(y<top-6||y>H+13)continue;
   const x=((W+98)*f.x+49+sin(.8*t+p)*(10+18*z)+sin(.42*t+f.y*4)*17+t*(4+z*9))%(W+98)-49;
   let k=clip((y-top)/17);
   for(const r of safe){
    const dist=max(r.left-x,x-r.right,r.top-y,y-r.bottom);
    if(dist<18)k=min(k,r.opacity+(1-r.opacity)*max(0,dist)/18)
   }
   const size=(1.16+z*z*4.45)*(.94+.10*cos(p+t*2))*(W<600?.8:1);
   powder(c,x,y,size,f.variant,k*(.69+.29*z),.38*sin(p+t*.7))
  }
 }
}

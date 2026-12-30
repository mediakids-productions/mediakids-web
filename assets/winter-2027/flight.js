export function mkFlight(c,t,width,band=100){
 const {sin,cos,PI}=Math, tau=PI*2;
 const duration=width<650?5.9:7.3, u=(t-.22)/duration;
 if(u<0||u>1.12)return false;
 const size=Math.min(.91,band/117,Math.max(.47,width/1530)), phase=t*7.35;
 function pos(q){return [-180*size+(width+360*size)*(q+.039*sin(q*tau)),band*(.50+.067*sin(4*PI*q+.3))]}
 const [x,y]=pos(u);
 function group(x,y,r,draw){c.save();c.translate(x,y);c.rotate(r);draw();c.restore()}
 function paint(top,bot,a,b){const g=c.createLinearGradient(0,a,0,b);g.addColorStop(0,top);g.addColorStop(1,bot);return g}
 function oval(x,y,rx,ry,col,r=0){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,r,0,tau);c.fill()}
 function p(s,fill,stroke,w=1){const v=new Path2D(s);if(fill){c.fillStyle=fill;c.fill(v)}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(v)}}
 function line(x,y,X,Y,w,col){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 const dark='#48252b',red='#cc1733',milk='#fffaf3',caramel='#ad5027',gold='#ffbf33';
 function eye(x,y,k){oval(x,y,2.25,Math.max(.48,3.1*k),dark);if(k>.5)oval(x+.65,y-1,.87,.87,'white')}
 function bell(x,y){oval(x,y,4.3,4.3,'#ca6617');oval(x,y-.8,3.8,3.6,gold);oval(x-1,y-2,1.6,1.3,'#fff9b1')}
 c.save();c.lineCap='round';c.lineJoin='round';
 for(let i=0;i<43;i++){
  const age=(t*.87+i/43)%1,[a,b]=pos(u-age*1.08/duration),r=size*(2+3.3*sin(43*i)**2);
  group(a-115*size,b+size*(31+age*16*sin(i*49)),t*1.4+i,()=>{
   c.globalAlpha=(1-age)*.94;
   if(i%4)oval(0,0,r*.5,r*.5,i%3?'#f7b72b':'#81ceff');
   else p('M0 '+(-r)+' Q0 0 '+r+' 0 Q0 0 0 '+r+' Q0 0 '+(-r)+' 0 Q0 0 0 '+(-r),'#ffc434')
  })
 }
 c.translate(x,y);c.scale(size,size);c.rotate(.025*cos(u*tau*2));
 const sy=3*sin(phase-.9)+3, lift=i=>5.7*sin(phase+i*1.3)-i*7;
 for(let i=0;i<2;i++){
  const start=i?34:-68, end=i?131:32, h=i?lift(0):sy-2;
  const path='M'+start+' '+h+' Q'+((start+end)/2)+' '+(h+13+3*sin(phase))+' '+end+' '+lift(i);
  p(path,null,'#bc6a1c',2.3);p(path,null,'#ffe78c',1);
 }
 function deer(i){
  const a=phase+i*1.3,wag=sin(a),blink=Math.min(1,Math.abs(sin(t*1.32+i)) * 13);
  group(10+i*99,lift(i),.067*cos(a),()=>{
   function leg(front,far){
    const f=front?1:-1,j=a+(front?0:3)+(far?1.08:0),color=far?'#924228':'#d8843f';
    group(f*13,5,.78*sin(j)-f*.62,()=>{
     line(0,0,0,12,6.5,color);
     group(0,11,.82+.59*sin(j-1.25),()=>{
      line(0,0,0,12,5.2,color);oval(.4,13,3.5,4,dark);oval(1.8,11,1.6,.75,'#976059')
     })
    })
   }
   leg(1,1);leg(0,1);
   group(-19,0,.33*sin(2*a),()=>{oval(-4,-5,5.7,9,'#bd6c38',-.8);oval(-4,-3,3.6,7,milk,-.8)});
   oval(0,2,22,12,paint('#f5ae51','#ac4b22',-10,14));
   oval(5,8,13,6,'#ffe6bd');
   for(const X of [-13,-8,-4])oval(X,-3+2*cos(X),1.4,1.35,'#fff1bb');
   leg(1,0);leg(0,0);
   group(16,1,-.13+.07*wag,()=>{
    oval(1,-5,9,13,'#e29348',.25);
    p('M-8 -7 Q1 1 11 -3',null,red,5.2);bell(10,1);
    group(8,-19,.105*sin(a+.75),()=>{
     for(const k of [-1,1])group(k*7,-10,k*.39,()=>{
      p('M0 2 Q-2 -4 0 -12 M0 -5 Q-6 -6 -6 -10',null,'#743d25',3.4);
     });
     group(-9,-6,.48+.21*sin(a*1.72),()=>{oval(-5,0,10,5,'#b85a29');oval(-6,0,6,2.5,'#ffc399')});
     oval(0,0,16.5,14.5,paint('#ffc978','#c86c30',-15,14));
     oval(7,6,12,8,'#ffe8c9');oval(-6,5,4,2.4,'#ff9a7e');eye(-2,-1,blink);eye(10,-2,blink);
     p('M4 8 q3 3 6 0',null,dark,1.2);
     if(i){c.shadowColor='#ff441d';c.shadowBlur=5+3*sin(phase)}
     oval(16,3,5.3,4.55,i?'#f52637':dark);c.shadowBlur=0;oval(17,1.4,1.55,1.1,'#fff4de')
    })
   })
  })
 }
 deer(0);deer(1);

 group(-105,sy,.053*sin(phase-.43),()=>{
  p('M-27 19 L-23 33 M23 19 L17 33 M-46 33 H33 Q47 33 44 23 Q42 18 37 22',null,'#ab531c',5);
  p('M-27 19 L-23 33 M23 19 L17 33 M-46 33 H33 Q47 33 44 23 Q42 18 37 22',null,gold,3);
  group(-32,-3,.12*sin(phase-1.3),()=>{
   oval(-2,1,20,16,'#15558a');c.fillStyle='#037a77';c.fillRect(-16,-16,26,22);
   line(-4,-16,-4,4,3,gold);line(-15,-11,9,-11,3,gold);
   oval(-9,-18,6,3,gold,.43);oval(0,-18,6,3,gold,-.43)
  })
  group(0,2,.075*cos(phase-.42),()=>{
   oval(0,4,21,21,red);
   group(-13,-4,-.9+.46*sin(10*t),()=>{
    line(0,0,0,-20,12,red);line(-5,-17,5,-17,5,milk);
    oval(0,-24,6,7,'#10736f');oval(5,-22,3,4,'#128680',.35)
   });
   group(2,-17,.095*cos(phase*.76),()=>{
    oval(0,2,19.5,21,'#e8eefa');oval(0,1,19.7,20,milk);
    oval(2,-3,16,13,'#ffbd90');
    oval(-10,2,4.5,2.6,'#ff8576');oval(13,2,4.5,2.6,'#ff8576');
    eye(-4,-2,Math.min(1,Math.abs(cos(2*t))*10));eye(9,-2,1);
    oval(3,10,4,4,dark);oval(3,12,3,1.6,'#fd747d');
    oval(-3,6,8,4,'white',-.33);oval(10,6,8,4,'white',.33);oval(4,3,4.2,3.1,'#fa7c62');
    p('M-18 -9 Q-18 -27 -33 -13 Q-7 -42 13 -18 L17 -10Z',paint('#ff4539','#b50528',-27,-8));
    oval(-33,-12+2.4*sin(phase),5.4,5.4,milk);
    p('M-17 -9 Q0 -17 17 -10',null,'#fdf7ee',7);
   });
   oval(21,1,10,6,red,-.26);oval(28,0,4.3,6.5,milk);oval(33,-2,6,5.5,'#147872');
  });
  const bowl='M-52 -2 Q-44 -9 -34 -1 Q-22 10 8 10 Q26 10 33 3 Q43 -4 40 6 Q36 27 15 27 H-21 Q-43 26 -52 -2Z';
  p(bowl,paint('#f83244','#a80026',0,27),'#9f3314',3);p(bowl,null,gold,2);
  p('M-5 11 L-3 16 L3 16 L-2 19 L0 24 L-5 21 L-10 24 L-8 19 L-13 16 L-7 16 Z','#ffe67f');
  bell(-47,-2);bell(38,3)
 });
 c.restore();return true;
}

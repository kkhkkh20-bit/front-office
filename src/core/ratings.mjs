/* 내부 능력과 화면 척도의 순수 변환. 게임 상태를 참조하지 않는다. */
/* Display curve (owner 11-28): domestic regular average about 54, league top 1-2 in the 70s, an 80+ domestic player is a once-in-20-years star,
   MLB regulars live in the 80s-90s (MLB regular average internal 73 = 85), MLB MVP 95+. Display only: the internal 20-80 ability is unchanged.
   DV_PTS_L: the curve before 11-28. Game rules written in display numbers (cup/ladder limits, elite growth, overseas training steps, draft roles,
   stamina gate, pick grades) keep using it through dvRawL/dvL so the game itself does not change. */
/* low end raised 11-30 (owner, cafe 담배값만: an amateur showed "3"): was [20,3],[28,12],[34,22],[39,31],[42,36],[44,40]; owner: even the weakest pro hopeful has a base, floor 25 */
export const DV_PTS=[[20,25],[28,29],[34,32],[39,35],[42,38],[44,41],[47,46],[49,50],[52,54],[55,58],[57.5,62],[60,66.5],[62,70],[63,72],[66,75.5],[69,78.5],[71,81],[73,85],[76,90],[79,95],[82,98],[85,100]];
export const DV_PTS_L=[[20,30],[24,42],[35,52],[45,58],[51,63],[58,73],[65,84],[72,95],[78,100]];
function curve(P,x){ if(x<=P[0][0])return P[0][1]; for(let i=1;i<P.length;i++){ const [a,b]=P[i-1],[c,d]=P[i]; if(x<=c)return b+(x-a)*(d-b)/(c-a); } return 100; }
export function dvRaw(x){ return curve(DV_PTS,x); }
export function dv(x){ return typeof x==='number'&&isFinite(x)?Math.round(dvRaw(x)):x; }
export function dvRawL(x){ return curve(DV_PTS_L,x); }
/* old-curve display number (ladder/cup stored deck OVR, pre-11-28) -> current display number, for showing ladder numbers on the same scale as the rest of the game. Pure */
export function dvLtoN(v){ if(typeof v!=="number"||!isFinite(v))return v; let lo=0,hi=100; for(let i=0;i<40;i++){ const m=(lo+hi)/2; if(dvRawL(m)<v)lo=m; else hi=m; } return Math.round(dvRaw((lo+hi)/2)); }
export function dvL(x){ return typeof x==='number'&&isFinite(x)?Math.round(dvRawL(x)):x; }
/* 평가 오차를 화면 점수(100점 척도)로: 내부 척도 ±sd가 화면에서 몇 점인지 */
export function dvSd(c,sd){ if(!(sd>0)||typeof c!=='number')return Math.max(1,Math.round(sd||0)); return Math.max(1,Math.round((dvRaw(c+sd)-dvRaw(c-sd))/2)); }

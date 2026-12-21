S=/home/claude/salagiochionline/sorgenti/rapiliardi/src
{ grep -E "^(function rng|function hash2|const clamp|const TT=|const BLOCK=|const PLANTABLE=)" $S/00-head.js; cat $S/01-world.js; cat <<'J'
buildWorld();
const cnt=(t)=>{let n=0;for(let k=0;k<WW*WH;k++)if(W.T[k]===t)n++;return n};
module.exports={W,ZONES,WW,WH,TT,BLOCK};
J
} > world.js

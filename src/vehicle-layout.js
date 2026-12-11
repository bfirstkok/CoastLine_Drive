export const wheelCorners=['FL','FR','RL','RR']
export const assetKey=car=>car.trim||car.style

export function wheelNodeNames(corner){
  return {axle:'Axle_'+corner,roll:'Wheel_'+corner}
}


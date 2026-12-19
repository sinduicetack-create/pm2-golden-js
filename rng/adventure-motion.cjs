'use strict'
const {sizes}=require('./adventure-map.cjs')
// Original segment 15 departure arguments: area, camera column/row, sprite column/row, facing.
const entries=Object.freeze({
 RPGE:[1,0,50,4,10,3],RPGW:[2,172,26,21,8,2],RPGS:[3,48,0,13,6,1],RPGN1:[4,88,56,13,15,0]
})
const directions=Object.freeze({north:[0,-1,0],south:[0,1,1],west:[-1,0,2],east:[1,0,3]})
function beginExpedition(region){
 if(!Object.hasOwn(entries,region))throw Error('Unknown expedition entrance')
 const [area,cameraX,cameraY,column,row,facing]=entries[region]
 return {region,area,cameraX,cameraY,column,row,facing}
}
// This routine is only the camera update AFTER the original movement checker accepts a tile.
// It does not decide collisions, resource costs, return-to-castle, or event transitions.
function shiftExpeditionCamera(s,direction){
 if(!Object.hasOwn(directions,direction)||!Object.hasOwn(sizes,s.region))throw Error('Unknown expedition direction or map')
 let {cameraX,cameraY,column,row}=s
 const [dx,dy,facing]=directions[direction], [width,height]=sizes[s.region]
 const x=cameraX+column+dx,y=cameraY+row+dy
 if(x<0||x>=width||y<0||y>=height)throw Error('Expedition step leaves the map')
 column+=dx;row+=dy
 if(cameraX>0&&column<4){cameraX--;column++}
 if(cameraX+28<width&&column>22){cameraX++;column--}
 if(cameraY>0&&row<4){cameraY--;row++}
 if(cameraY+24<height&&row>17){cameraY++;row--}
 return {...s,cameraX,cameraY,column,row,facing}
}
module.exports={beginExpedition,shiftExpeditionCamera}

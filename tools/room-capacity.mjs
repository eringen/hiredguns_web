export const MAX_PLAYERS=128;

// Count socket-owned player slots, excluding the live connection being replaced.
export function hasPlayerCapacity(rooms,replacedClient){
  let connected=0;
  for(const room of rooms.values()) for(const peer of room.peers){
    if(peer?.readyState===1 && peer!==replacedClient) connected++;
  }
  return connected<MAX_PLAYERS;
}

export const dbChannel = new BroadcastChannel('cleancontrol-db-sync');

export function triggerDbUpdate() {
  window.dispatchEvent(new CustomEvent('cleancontrol-db-updated'));
  dbChannel.postMessage('updated');
}

export function subscribeToDbUpdates(callback: () => void) {
  const handleUpdate = () => callback();
  window.addEventListener('cleancontrol-db-updated', handleUpdate);
  
  const handleChannelMessage = (e: MessageEvent) => {
    if (e.data === 'updated') {
      callback();
    }
  };
  dbChannel.addEventListener('message', handleChannelMessage);

  return () => {
    window.removeEventListener('cleancontrol-db-updated', handleUpdate);
    dbChannel.removeEventListener('message', handleChannelMessage);
  };
}

const { app, session } = require('electron');
app.whenReady().then(() => {
  console.log('session object exists:', !!session);
  if (session) {
    console.log('session keys:', Object.keys(session).sort().join(', '));
    if (session.defaultSession) {
      console.log('defaultSession exists');
      const proto = Object.getPrototypeOf(session.defaultSession);
      console.log('defaultSession own property names:', Object.getOwnPropertyNames(session.defaultSession).sort().join(', '));
      console.log('defaultSession prototype names:', Object.getOwnPropertyNames(proto).sort().join(', '));
      ['setDisplayMediaRequestHandler', 'setPermissionRequestHandler', 'setDevicePermissionHandler', 'setUserAgent'].forEach(name => {
        console.log(`${name}:`, typeof session.defaultSession[name]);
      });
    }
  }
  app.quit();
}).catch(err => {
  console.error('app error', err);
  process.exit(1);
});

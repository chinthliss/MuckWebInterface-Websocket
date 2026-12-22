The default export from the library will provide a reference. For the purposes of documentation, this is assumed to have been done by something like:

```
import mwiWebsocket from 'muckwebinterface-websocket'
```

The underlying interface will handle the actual connection, but it doesn't connect by default and needs to be launched with:

```
mwiWebsocket.init({<configuration>});
```

Configuration has the the following properties:
| Property | Description |
| - | - |
| websocketUrl | Where the websocket will connect to. |
| authenticationUrl | Where to request a single use token for the connection. |
| faker | Whether to use a faker (for testing) |
| debug | Whether console logging starts enabled|
Whilst all the properties are technically optional, the two URLs are mandatory outside of testing.

# Channels

A page using it needs to join channels that they intend to use on that particular page.
```
const myChannel = mwiWebsocket.channel('channelname');
```

The object returned by such is the interface for receiving/sending on that channel.

Handlers for incoming messages are registered via the .on() function for each message wanted. When a message is received, they'll be called asynchronously with (data).
```
myChannel.on('hello', (data) => {
    console.log("I received a greeting from the muck with the following data:", data);
});
```

Sending a message is done via the send(message, data) method on the Channel object. To complete the example above so that the page responds to the muck instead of logging to the console:
```
myChannel.on('hello', (data) => {
    myChannel.send('returnMessage', 'I received your greeting!');
});

```

The following additional methods are available on the channel object:  
name()        -- Returns the present channel's name.  
any(callback) -- Registers a callback to receive an event on any message.  
The any callback will receive the arguments (message, data, direction) with direction being a boolean that's true if it's outgoing and false otherwise.  

# Additional functions
The mwiWebsocket object provides a few additional functions:

| Function                          | Description                                                                  |
|-----------------------------------|------------------------------------------------------------------------------|
| onError(callback)                 | Register a callback that's passed any errors that occur with the connection. |  
| onConnectionStateChanged(callback) | Register a callback to receive events when the system connects/disconnects. On registering an event with the current state is triggered.  |
| onSystemNotification(callback) | Register a callback to receive system notifications from the muck.  |
| onPlayerChanged(callback)         | Register a callback to receive events when the active player changes.        |  
| getPlayerName()                      | Returns the name of the presently active player or null.          |
| getPlayerDbref()                     | Returns the dbref, as an int, of the presently active player or null.          |
| isPlayerSet()                     | Returns true if an active player exists.                                     |
| getConnectionState()              | Returns the present connection status.                                       |
| setDebug(boolean)                        | Sets whether to log additional details to the console.                     |
| shutdown()                        | Drops any current connection and prevents auto-reconnecting.|

# Muck sent channel events
After joining a channel, the muck may send the following channel messages to the connecting client on that channel:

| Message          | When it occurs                                                                      |
|------------------|-------------------------------------------------------------------------------------|
| connected        | For any time a connection to the given channel is formed. This includes reconnects. |
| playerConnected  | For the first time a player joins a channel.                                        |
| accountConnected | For the first time a player's account joins a channel.                              |
In each case, data will be the timestamp taken from `systime` on the muck.
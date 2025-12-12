const express = require('express');
const socketIO = require('socket.io');
const path = require('path');
const fs = require('fs');
const dialogflow = require('@google-cloud/dialogflow');

// Correct credentials path (relative to this file)
const CREDENTIALS_PATH = path.join(__dirname, 'newagent1-ogso-8fd560028beb.json');

//  Load service account credentials
const CREDENTIALS = JSON.parse(fs.readFileSync(CREDENTIALS_PATH));

//  Initialize Dialogflow session client
const projectId = CREDENTIALS.project_id;
const sessionClient = new dialogflow.SessionsClient({
  credentials: {
    private_key: CREDENTIALS['private_key'],
    client_email: CREDENTIALS['client_email'],
  }
});
const sessionId = '123456'; // You can also generate a UUID per connection

//  Set up Express server
const app = express();
const server = app.listen(5000, () => {
  console.log(' Server running at http://localhost:5000');
});

//  Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

//  Serve HTML page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views/index.html'));
});

//  Set up Socket.IO
const io = socketIO(server);

io.on('connection', (socket) => {
  console.log('🟢 User connected');

  socket.on('chat message', async (message) => {
    console.log('👤 User said:', message);

    try {
        const sessionPath = `projects/${projectId}/agent/sessions/${sessionId}`;
      const request = {
        session: sessionPath,
        queryInput: {
          text: {
            text: message,
            languageCode: 'en-US',
          },
        },
      };

      const responses = await sessionClient.detectIntent(request);
      const result = responses[0].queryResult;
      const botReply = result.fulfillmentText || "I didn't get that.";

      console.log('🤖 Bot says:', botReply);
      socket.emit('bot reply', botReply);

    } catch (error) {
      console.error('❌ Dialogflow Error:', error);
      socket.emit('bot reply', 'Sorry, something went wrong.');
    }
  });
});

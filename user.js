import { MongoClient } from 'mongodb';
export default async function handler(req, res) {
const code = req.query.code;
if (!code) return res.status(400).send('No code');


const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
method: 'POST',
headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
body: new URLSearchParams({
client_id: process.env.DISCORD_CLIENT_ID,
client_secret: process.env.DISCORD_CLIENT_SECRET,
grant_type: 'authorization_code',
code,
redirect_uri: process.env.SITE_URL + '/api/callback'
})
});
const tokenJson = await tokenRes.json();
if (!tokenJson.access_token) return res.status(400).json(tokenJson);


const userRes = await fetch('https://discord.com/api/users/@me', { headers: { Authorization: `Bearer ${tokenJson.access_token}` } });
const userJson = await userRes.json();


const mongo = new MongoClient(process.env.MONGODB_URI);
await mongo.connect();
const users = mongo.db('zoubet').collection('users');
await users.updateOne({ discordId: userJson.id }, { $set: { discordId: userJson.id, username: userJson.username, discriminator: userJson.discriminator } }, { upsert: true });
await mongo.close();


// redirige vers la page principale
res.writeHead(302, { Location: process.env.SITE_URL + '/?connected=1' });
res.end();
}
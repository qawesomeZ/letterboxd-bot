# Letterboxd Discord Bot

A Discord bot that automatically posts Letterboxd reviews from opted-in server members. Each server is independent — members opt in per server, reviews only appear in the server they opted in from, and admins can pause or disable it at any time.

---

## Setup

### 1. Create a Discord Application

1. Go to [discord.com/developers/applications](https://discord.com/developers/applications) → **New Application**
2. Give it a name, then go to **Bot** → **Add Bot**
3. Click **Reset Token**, copy it — this is your `DISCORD_TOKEN`
4. Copy the **Application ID** from the General Information page — this is your `DISCORD_CLIENT_ID`
5. Under the Bot tab, disable all Privileged Gateway Intents (the bot doesn't need them)

### 2. Invite the Bot to Your Server

Go to **OAuth2 → URL Generator** and set:
- Scopes: `bot`, `applications.commands`
- Bot Permissions: **Send Messages**, **Embed Links**

Use the generated URL to invite the bot.

### 3. Register Slash Commands

Do this once from your local machine. Fill in your `.env` first:

```
copy .env.example .env
```

Open `.env` and set:
```
DISCORD_TOKEN=your_token_here
DISCORD_CLIENT_ID=your_client_id_here
POLL_INTERVAL_MINUTES=1440
```

Then install dependencies and register:
```
npm install
npm run register
```

You should see `✅ Commands registered successfully.`

### 4. Push to GitHub

```
git add .
git commit -m "initial commit"
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin master
```

Your `.env` and `data.json` are in `.gitignore` and won't be pushed.

### 5. Deploy to Oracle Cloud (free forever)

Oracle Cloud's Always Free tier gives you a VM that never expires and never charges you. You'll need a credit card to sign up but won't be billed as long as you only use Always Free resources.

**Create a VM:**
1. Sign up at [cloud.oracle.com](https://cloud.oracle.com)
2. Go to **Compute → Instances → Create Instance**
3. Name it anything, pick **Ubuntu 22.04** as the image
4. Make sure the shape says **Always Free eligible** (the default micro shape qualifies)
5. Download the SSH key pair it offers you — save the private key somewhere safe
6. Click **Create** and wait for it to show **Running**

**Connect to the VM:**
```
ssh -i path/to/your/private-key ubuntu@YOUR_VM_IP
```

**Set up the VM:**
```bash
# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install git and clone your repo
sudo apt install -y git
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO

# Install dependencies
npm install

# Create your .env
nano .env
```

In nano, paste your env variables, then press `Ctrl+X`, `Y`, `Enter` to save.

**Run with PM2 so it stays up:**
```bash
sudo npm install -g pm2
pm2 start npm --name letterboxd-bot -- start
pm2 save
pm2 startup
```

Run the command that `pm2 startup` prints out, then the bot will survive reboots automatically.

**To update the bot after pushing changes to GitHub:**
```bash
git pull
pm2 restart letterboxd-bot
```

### 6. Set up the bot in each server

Once the bot is running, do this in each server:
1. Go to the channel where you want reviews posted
2. Run `/lb-setchannel` — admins only
3. Members can now run `/lb-join <handle>` to opt in

---

## Commands

| Command | Who | Description |
|---|---|---|
| `/lb-setchannel` | Admins | Set the channel where reviews will be posted |
| `/lb-pause` | Admins | Pause review posting without removing anyone |
| `/lb-resume` | Admins | Resume review posting |
| `/lb-join <handle>` | Anyone | Link your Letterboxd account and opt in |
| `/lb-leave` | Anyone | Opt out of this server |
| `/lb-displayname` | Anyone | Choose whether your Discord or Letterboxd username shows on your reviews |
| `/lb-status` | Anyone | See your linked account and current settings |
| `/lb-list` | Anyone | See all opted-in members |

All replies are ephemeral — only you can see them.

---

## How It Works

Every `POLL_INTERVAL_MINUTES` minutes the bot fetches the public RSS feed for each opted-in member and posts any reviews newer than the last check. No database is needed — the poll interval is used to determine what's new.

One thing to know: if the bot is offline for a while, reviews posted during that downtime will be missed when it comes back. At once a day this is unlikely to matter much.

Member data is saved in `data.json` in the project folder on your VM.

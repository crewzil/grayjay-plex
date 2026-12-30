# Plex for Grayjay

A source for [Grayjay](https://grayjay.app) that plays your own Plex library, sorted into three folders.

- **TV:** every series, in every language
- **Movies:** every film and standup special, in every language
- **Media:** everything else, such as races and other sport, concerts, home videos and music

Not made or endorsed by Plex or FUTO.

## Install on your phone

1. In Grayjay, open **Sources**, then add a source and choose **Install by URL**.
2. Enter `https://github.com/crewzil/grayjay-plex/raw/main/p` and install it.
3. Open the new source and press **Login**. It shows a four-character code.
4. In your phone's browser, open plex.tv/link, sign in and enter the code. Go back to Grayjay, which finishes by itself.
5. Press **Import Subscriptions** on the source's page and pick TV, Movies and Media. They then sit in Subscriptions as your three folders.

## Add it to Android TV

1. On the TV, open **Sources**, choose **Add source** and enter the same address.
2. On the TV, open **Sync** and turn it on. It shows a QR code.
3. On the phone, open the **TV** entry in Grayjay's menu, choose **Add TV**, your TV type and **Yes, it's installed**, then **Scan pairing code**. Approve it on the TV.
4. The phone then asks **Send plugin credentials?** Choose Plex and send. The TV keeps the sign-in.

Grayjay's TV screens can't sign in to a source by themselves. Pairing also brings the three folders across.

To cast instead, use FUTO's FCast Receiver app on the TV. Chromecast can't play many Plex files.

## Inside a folder

The newest titles come first. **Playlists** lists every series by name, or films by genre. Search inside a folder looks only there.

## How sorting works

1. A library whose name says standup goes to Movies.
2. A library whose name says sport, racing, concerts or home videos goes to Media.
3. A library whose name says TV, series or drama goes to TV. One that says movies or films goes to Movies. Chinese, Korean and Japanese names work too.
4. A library with no such word follows its Plex type. Plex's "Other videos" libraries go to Media.
5. Inside TV and film libraries, titles such as Formula 1, MotoGP and UFC go to Media. "F1" the film and "Drive to Survive" do not.

The source's settings can move or hide a library, add more names or turn step 5 off. Photos are left out.

## What is stored on the phone and TV

- Your Plex sign-in, encrypted by Grayjay. You never type your password in Grayjay.
- Temporary picture and video links, which stop working within about two days.
- Remove a sign-in with **Logout** on the source, or in Plex under Settings, Authorized Devices.

The source may contact plex.tv, plex.direct and usbx.me, and nothing else. For a server with its own domain name, add that domain to `allowUrls` in the JSON file.

## Good to know

- Videos start at the best quality in Plex. "Start videos at" in the settings can hold them to 1080p or 720p, for slow connections or mobile data.
- Files with Dolby or DTS sound start with converted sound, because many phones play them silently. Every version is under the quality button.
- Subtitle files beside a video show in Grayjay's subtitle list. Subtitles inside the video file need the Subtitle language setting, and Plex then draws them into the picture.
- Watching progress is saved to Plex. A setting turns this off.
- `p` is a short copy of `Plex.json`. `PlexTV.json`, `PlexMovies.json` and `PlexMedia.json` are the same thing as three separate sources.

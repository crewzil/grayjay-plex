# Plex for Grayjay

Three sources for [Grayjay](https://grayjay.app) that play your own Plex library.

- **Plex TV:** every series, in every language
- **Plex Movies:** every film, in every language
- **Plex Media:** everything else, such as races and other sport, concerts, home videos and music

Not made or endorsed by Plex or FUTO.

## Install on Android

1. In Grayjay, open **Sources**, then add a source and choose **Install by URL**.
2. Paste the address of `PlexTV.json` and install it.
3. Open the new source and press **Login**. It shows a four-character code.
4. In your phone's browser, open plex.tv/link, sign in and enter the code. Go back to Grayjay, which finishes by itself.
5. Do the same with `PlexMovies.json` and `PlexMedia.json`.

Import Subscriptions on a source's page adds your libraries as pages, so you can browse them by name.

## Install on Android TV

1. Set the sources up on your phone as above. Grayjay's TV screens can't sign in to a source by themselves.
2. On the TV, open **Sources**, choose **Add source** and enter an address. `tv`, `movies` and `media` are short copies of the three JSON files, so there is less to type.
3. On the phone, open **TV** in Grayjay's menu, pick your TV and press **Send credentials**. Phone and TV need to be paired with Sync first.

You can also skip the TV install and cast from the phone.

## How sorting works

1. A library whose name says sport, racing, concerts or home videos goes to Media.
2. A library whose name says TV, series or drama goes to TV. One that says movies or films goes to Movies. Chinese, Korean and Japanese names work too.
3. A library with no such word follows its Plex type. Plex's "Other videos" libraries go to Media.
4. Inside TV and film libraries, titles such as Formula 1, MotoGP and UFC go to Media. "F1" the film and "Drive to Survive" do not.

Each source's settings can add or hide a library, add more names or turn step 4 off. Photos are left out.

## What is stored on the phone

- Your Plex sign-in, one per source, encrypted by Grayjay. You never type your password in Grayjay.
- Temporary picture and video links, which stop working within about two days.
- Remove a sign-in with **Logout** on the source, or in Plex under Settings, Authorized Devices.

The sources may contact plex.tv, plex.direct and usbx.me, and nothing else. For a server with its own domain name, add that domain to `allowUrls` in the three JSON files.

## Good to know

- Files with Dolby or DTS sound start with converted sound, because many phones play them silently. Every version is under the quality button.
- Subtitle files beside a video show in Grayjay's subtitle list. Subtitles inside the video file need the Subtitle language setting, and Plex then draws them into the picture.
- Watching progress is saved to Plex. A setting turns this off.

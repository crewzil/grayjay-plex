{
	"name": "Plex",
	"description": "Your own Plex library, with TV, Movies and Media as folders.",
	"author": "Private build",
	"authorUrl": "",
	"platformUrl": "https://app.plex.tv/",
	"scriptUrl": "./PlexScript.js",
	"version": 5,
	"iconUrl": "./Plex.png",
	"id": "e2b7c9f4-5d18-4c63-9a02-7f1b3e6d8c55",
	"scriptSignature": "LKxpIDfb5MhCqDgnskPGVzw8pbWFZ/qyhIZgovs1Sp7flymBI0RrP9C3OQeMfQwYa0EnJjjkdHOtKei3QIgkU6VHtTdPTK/0ASLcxNkQOT9QcfJ6B3ps+GEcjG4h6qFdRdvNn41dkSwvWXQsPwQFnrAW+2G0a1zvN+TzsE7XoSmQ75wakFoScnjzmFJOzLOf+6KX2/3t5a5bsg0aBanYEp5dDk7mRfCkuL3klKu+dPaOGWKBnJ2vQtATV9gr4lMO/rbSWMhgEVc1D/winvm3oxxCR0BtTGh9tHzi6u9T5W1+7BUHRg/liie5aCH7X1vvhaZqDvEuSltX13b+o2EeVg==",
	"scriptPublicKey": "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAuUNua/+rthxmSCgp9ghlI1l+xpba7g5QB/xMftWjEq4eMo/pBgxmGMbR6pu6M5AkgP+v8CD4i6BLArwjNfP5md4Hb9Md3FnEcFRGpQywd4C5TpNPmd30K6BVjmLy+hdEiyFBffT8Uml7UVpZ6u08dNrbZAzXAjSKWlQFFNK1zyiHQH7XzjRv9fdikMlfWk3pjb4v4amYz+vgcHcLkTLthnFmnXCzvLhocflaXiwXx4oqOFECZLMJV28253JmkWFgPMYfcbQeQgBMIVEhCu4yedwvFCUHzoJfyqTVrxmvSR7Y6aQYVps4pAdMrm+4apNrpRhN1QpS9MzoYVTcxI/ihQIDAQAB",
	"packages": [
		"Http"
	],
	"allowEval": false,
	"allowUrls": [
		"plex.tv",
		".plex.direct",
		".usbx.me"
	],
	"enableInHome": true,
	"enableInSearch": true,
	"enableInShorts": false,
	"constants": {
		"section": "all"
	},
	"authentication": {
		"loginUrl": "data:text/html;charset=utf-8;base64,PCFkb2N0eXBlIGh0bWw+CjxodG1sIGxhbmc9ImVuIj48aGVhZD48bWV0YSBjaGFyc2V0PSJ1dGYtOCI+CjxtZXRhIG5hbWU9InZpZXdwb3J0IiBjb250ZW50PSJ3aWR0aD1kZXZpY2Utd2lkdGgsaW5pdGlhbC1zY2FsZT0xIj4KPHRpdGxlPlNpZ24gaW4gdG8gUGxleDwvdGl0bGU+CjxzdHlsZT4KYm9keXttYXJnaW46MDtiYWNrZ3JvdW5kOiMxNzE4MWI7Y29sb3I6I2YyZjJmMjtmb250OjE3cHgvMS41IHN5c3RlbS11aSxzYW5zLXNlcmlmfQptYWlue21heC13aWR0aDoyNnJlbTttYXJnaW46MCBhdXRvO3BhZGRpbmc6MnJlbSAxLjI1cmVtfQpoMXtmb250LXNpemU6MS4zNXJlbTttYXJnaW46MCAwIDEuMjVyZW19Cm9se3BhZGRpbmctbGVmdDoxLjI1cmVtO21hcmdpbjowfWxpe21hcmdpbi1ib3R0b206Ljc1cmVtfQojY29kZXtmb250OjcwMCAzLjI1cmVtLzEuMiB1aS1tb25vc3BhY2UsbW9ub3NwYWNlO2xldHRlci1zcGFjaW5nOi4yNWVtO3RleHQtYWxpZ246Y2VudGVyO21hcmdpbjoxLjVyZW0gMDtwYWRkaW5nOi43NXJlbSAwIC43NXJlbSAuMjVlbTtib3JkZXItcmFkaXVzOi43NXJlbTtiYWNrZ3JvdW5kOiMyNjI4MmQ7Y29sb3I6I2Y1Yjk0Mjt1c2VyLXNlbGVjdDphbGw7LXdlYmtpdC11c2VyLXNlbGVjdDphbGx9CiNzdGF0ZXtjb2xvcjojYzRjNmNiO21pbi1oZWlnaHQ6M2VtfQpidXR0b257Zm9udDppbmhlcml0O3BhZGRpbmc6Ljc1cmVtIDEuMjVyZW07Ym9yZGVyOjA7Ym9yZGVyLXJhZGl1czouNnJlbTtiYWNrZ3JvdW5kOiNmNWI5NDI7Y29sb3I6IzE3MTgxYjtmb250LXdlaWdodDo2MDB9CltoaWRkZW5de2Rpc3BsYXk6bm9uZX0KPC9zdHlsZT48L2hlYWQ+PGJvZHk+PG1haW4+CjxoMT5TaWduIGluIGZvciBQbGV4PC9oMT4KPG9sPjxsaT5PcGVuIDxiPnBsZXgudHYvbGluazwvYj4gaW4gYW55IGJyb3dzZXIsIG9uIHRoaXMgcGhvbmUgb3IgYW5vdGhlciBkZXZpY2UuPC9saT4KPGxpPlNpZ24gaW4gdG8gUGxleCB0aGVyZSBhbmQgZW50ZXIgdGhpcyBjb2RlOjwvbGk+PC9vbD4KPGRpdiBpZD0iY29kZSIgYXJpYS1saXZlPSJwb2xpdGUiPi4uLi48L2Rpdj4KPHAgaWQ9InN0YXRlIiByb2xlPSJzdGF0dXMiPkFza2luZyBQbGV4IGZvciBhIGNvZGUuPC9wPgo8YnV0dG9uIGlkPSJhZ2FpbiIgaGlkZGVuPkdldCBhIG5ldyBjb2RlPC9idXR0b24+CjxwIHN0eWxlPSJjb2xvcjojOWE5Y2EzO2ZvbnQtc2l6ZTouOXJlbSI+WW91IG5ldmVyIHR5cGUgeW91ciBQbGV4IHBhc3N3b3JkIGhlcmUuIExlYXZlIHRoaXMgcGFnZSBvcGVuLCB0aGVuIGNvbWUgYmFjayB0byBpdC48L3A+CjwvbWFpbj48c2NyaXB0PgooZnVuY3Rpb24oKXsKdmFyIGFwaT0iaHR0cHM6Ly9wbGV4LnR2L2FwaS92MiIsJD1mdW5jdGlvbihpKXtyZXR1cm4gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaSl9LHBpbj1udWxsLGVuZHM9MCx0aW1lcj0wLGRvbmU9ZmFsc2U7CnZhciBieXRlcz1uZXcgVWludDhBcnJheSgxNik7Y3J5cHRvLmdldFJhbmRvbVZhbHVlcyhieXRlcyk7CnZhciBpZD0iZ3JheWpheS0iK0FycmF5LnByb3RvdHlwZS5tYXAuY2FsbChieXRlcyxmdW5jdGlvbihiKXtyZXR1cm4oIjAiK2IudG9TdHJpbmcoMTYpKS5zbGljZSgtMil9KS5qb2luKCIiKTsKZnVuY3Rpb24gaGVhZHModCl7dmFyIGg9eyJBY2NlcHQiOiJhcHBsaWNhdGlvbi9qc29uIiwiWC1QbGV4LUNsaWVudC1JZGVudGlmaWVyIjppZCwiWC1QbGV4LVByb2R1Y3QiOiJHcmF5amF5IFBsZXgiLCJYLVBsZXgtVmVyc2lvbiI6IjEiLCJYLVBsZXgtUGxhdGZvcm0iOiJBbmRyb2lkIiwiWC1QbGV4LURldmljZSI6IkFuZHJvaWQiLCJYLVBsZXgtRGV2aWNlLU5hbWUiOiJHcmF5amF5IFBsZXgifTtpZih0KWhbIlgtUGxleC1Ub2tlbiJdPXQ7cmV0dXJuIGh9CmZ1bmN0aW9uIHNheSh0LGFnYWluKXskKCJzdGF0ZSIpLnRleHRDb250ZW50PXQ7JCgiYWdhaW4iKS5oaWRkZW49IWFnYWlufQpmdW5jdGlvbiBhc2soKXtjbGVhclRpbWVvdXQodGltZXIpO3Bpbj1udWxsOyQoImNvZGUiKS50ZXh0Q29udGVudD0iLi4uLiI7c2F5KCJBc2tpbmcgUGxleCBmb3IgYSBjb2RlLiIpOwpmZXRjaChhcGkrIi9waW5zIix7bWV0aG9kOiJQT1NUIixoZWFkZXJzOmhlYWRzKCl9KS50aGVuKGZ1bmN0aW9uKHIpe2lmKCFyLm9rKXRocm93IHIuc3RhdHVzO3JldHVybiByLmpzb24oKX0pLnRoZW4oZnVuY3Rpb24ocCl7CnBpbj1wO2VuZHM9RGF0ZS5ub3coKSsoKHAuZXhwaXJlc0lufHw5MDApLTEwKSoxMDAwOyQoImNvZGUiKS50ZXh0Q29udGVudD1wLmNvZGU7c2F5KCJXYWl0aW5nIGZvciB5b3UgdG8gZW50ZXIgdGhlIGNvZGUuIik7dGltZXI9c2V0VGltZW91dChsb29rLDIwMDApCn0pLmNhdGNoKGZ1bmN0aW9uKGUpe3NheSgiUGxleCBkaWQgbm90IGdpdmUgYSBjb2RlICgiKyh0eXBlb2YgZT09PSJudW1iZXIiP2U6Im5vIGNvbm5lY3Rpb24iKSsiKS4iLHRydWUpfSl9CmZ1bmN0aW9uIGxvb2soKXtjbGVhclRpbWVvdXQodGltZXIpO2lmKCFwaW58fGRvbmUpcmV0dXJuOwppZihEYXRlLm5vdygpPmVuZHMpe2FzaygpO3JldHVybn0KZmV0Y2goYXBpKyIvcGlucy8iK3Bpbi5pZCx7aGVhZGVyczpoZWFkcygpfSkudGhlbihmdW5jdGlvbihyKXtpZihyLnN0YXR1cz09PTQwNCl7YXNrKCk7cmV0dXJuIG51bGx9cmV0dXJuIHIub2s/ci5qc29uKCk6e319KS50aGVuKGZ1bmN0aW9uKHApewppZighcClyZXR1cm47aWYocC5hdXRoVG9rZW4pe2ZpbmlzaChwLmF1dGhUb2tlbik7cmV0dXJufXRpbWVyPXNldFRpbWVvdXQobG9vaywyMDAwKX0pLmNhdGNoKGZ1bmN0aW9uKCl7dGltZXI9c2V0VGltZW91dChsb29rLDQwMDApfSl9CmZ1bmN0aW9uIGZpbmlzaCh0KXtkb25lPXRydWU7JCgiY29kZSIpLnRleHRDb250ZW50PSJEb25lIjtzYXkoIlNpZ25lZCBpbi4gR3JheWpheSBpcyBzYXZpbmcgaXQgbm93LiIpOwovKiBHcmF5amF5IHdhdGNoZXMgdGhpcyBwYWdlIGZvciBvbmUgcmVxdWVzdCB0byBwbGV4LnR2IHRoYXQgY2FycmllcyB0aGUgc2lnbi1pbiwga2VlcHMgaXQgZW5jcnlwdGVkLCBhbmQgY2xvc2VzIHRoZSBwYWdlLiAqLwp2YXIgbj0wOyhmdW5jdGlvbiBnbygpe2ZldGNoKGFwaSsiL3Jlc291cmNlcyIse2hlYWRlcnM6aGVhZHModCl9KS5jYXRjaChmdW5jdGlvbigpe30pLnRoZW4oZnVuY3Rpb24oKXtpZigrK248NSlzZXRUaW1lb3V0KGdvLDE1MDApO2Vsc2Ugc2F5KCJHcmF5amF5IGRpZCBub3QgY2xvc2UgdGhpcyBwYWdlLiBHbyBiYWNrIGFuZCBjaGVjayB3aGV0aGVyIHRoZSBzb3VyY2Ugc2hvd3MgTG9nb3V0LiBJZiBub3QsIHRyeSBhZ2Fpbi4iLHRydWUpfSl9KSgpfQokKCJhZ2FpbiIpLm9uY2xpY2s9ZnVuY3Rpb24oKXtkb25lPWZhbHNlO2FzaygpfTsKZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigidmlzaWJpbGl0eWNoYW5nZSIsZnVuY3Rpb24oKXtpZighZG9jdW1lbnQuaGlkZGVuKWxvb2soKX0pOwphc2soKX0pKCk7Cjwvc2NyaXB0PjwvYm9keT48L2h0bWw+Cg==",
		"domainHeadersToFind": {
			"plex.tv": [
				"X-Plex-Token",
				"X-Plex-Client-Identifier"
			]
		}
	},
	"settings": [
		{
			"name": "Sorting",
			"description": "Series go to TV, films and standup to Movies, and everything else to Media.",
			"type": "Header"
		},
		{
			"variable": "tvLibraries",
			"name": "Libraries that belong in TV",
			"description": "Plex library names, with commas between them. Only needed when one lands in the wrong folder.",
			"type": "String"
		},
		{
			"variable": "movieLibraries",
			"name": "Libraries that belong in Movies",
			"description": "Plex library names, with commas between them.",
			"type": "String"
		},
		{
			"variable": "mediaLibraries",
			"name": "Libraries that belong in Media",
			"description": "Plex library names, with commas between them.",
			"type": "String"
		},
		{
			"variable": "hide",
			"name": "Hide these libraries",
			"description": "Plex library names, with commas between them.",
			"type": "String"
		},
		{
			"variable": "sortEvents",
			"name": "Move sport out of TV and Movies",
			"description": "Formula 1, MotoGP, UFC, football and other sport go to Media even when they sit in a TV or film library.",
			"type": "Boolean",
			"default": "true"
		},
		{
			"variable": "eventNames",
			"name": "More sport and event names",
			"description": "Series with one of these names also go to Media, with commas between them. Films do when the title also has a year or a round.",
			"type": "String"
		},
		{
			"variable": "keepNames",
			"name": "Never treat as sport",
			"description": "Titles with these words stay in TV or Movies. Drive to Survive and F1 Academy already do.",
			"type": "String"
		},
		{
			"variable": "continueWatching",
			"name": "Start with Continue Watching",
			"description": "Puts what you are part way through in Plex at the top.",
			"type": "Boolean",
			"default": "true"
		},
		{
			"name": "Playing",
			"description": "",
			"type": "Header"
		},
		{
			"variable": "startQuality",
			"name": "Start videos at",
			"description": "The best quality can use a lot of mobile data on a phone.",
			"type": "Dropdown",
			"options": [
				"Best quality in Plex",
				"1080p",
				"720p",
				"Grayjay's own setting"
			],
			"default": "0"
		},
		{
			"variable": "directSound",
			"name": "Sound this device plays by itself",
			"description": "Files with other sound start as \"Original picture, converted sound\". You can always pick another one under quality.",
			"type": "Dropdown",
			"options": [
				"AAC, MP3, FLAC and Opus",
				"Those and Dolby Digital",
				"Everything"
			],
			"default": "0"
		},
		{
			"variable": "soundLanguage",
			"name": "Sound language",
			"description": "For example English or ko. Empty keeps the choice made in Plex. When set, the choice is also saved in Plex, as Plex's own apps do.",
			"type": "String"
		},
		{
			"variable": "subtitleLanguage",
			"name": "Subtitle language",
			"description": "Adds a quality with these subtitles in the picture when they are inside the file. Also saved in Plex.",
			"type": "String"
		},
		{
			"variable": "saveProgress",
			"name": "Save progress to Plex",
			"description": "Plex then remembers where you stopped and what you watched.",
			"type": "Boolean",
			"default": "true"
		},
		{
			"name": "Connection",
			"description": "",
			"type": "Header"
		},
		{
			"variable": "serverName",
			"name": "Plex server name",
			"description": "Only needed if your account has more than one server.",
			"type": "String"
		},
		{
			"variable": "linkToken",
			"name": "Links to pictures and video",
			"description": "Temporary links stop working after a day or two, so old posters in your history can go blank. Long-lived links keep working, but put your Plex token in Grayjay's history and backups.",
			"type": "Dropdown",
			"options": [
				"Temporary (safer)",
				"Long-lived"
			],
			"default": "0"
		}
	],
	"changelog": {
		"1": [
			"First version"
		],
		"2": [
			"One combined source with TV, Movies and Media as folders",
			"Standup comedy goes to Movies"
		],
		"4": [
			"Clearer wording for TVs"
		],
		"5": [
			"Videos start at the best quality instead of 720p"
		]
	}
}

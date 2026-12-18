export interface Station {
  id: string
  name: string
  url: string
  backups?: string[]
  favicon: string
  tags: string[]
  codec: string
  bitrate: number
  hls: boolean
  city: string
  votes: number
}

export const STATIONS: Station[] = [
  {
    "id": "84338cd3-79a8-4da0-b454-b89ce588a89e",
    "name": "AIR Hyderabad A",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio032/playlist.m3u8",
    "favicon": "",
    "tags": [
      "news talk"
    ],
    "codec": "AAC",
    "bitrate": 95,
    "hls": true,
    "city": "hyderabad",
    "votes": 719
  },
  {
    "id": "003e39e9-aee0-4941-951e-0b8441f647a6",
    "name": "Air telugu",
    "url": "https://stream-151.zeno.fm/7kbt507d3qzuv",
    "favicon": "https://stream-151.zeno.fm/7kbt507d3qzuv",
    "tags": [
      "telugu"
    ],
    "codec": "MP3",
    "bitrate": 64,
    "hls": false,
    "city": "telangana and andhra pradesh ",
    "votes": 106
  },
  {
    "id": "499639a1-0f5c-4d15-ac16-ce62c96b1c0a",
    "name": "Akashvani Anantapur",
    "url": "https://radio.wavespb.com/live/3bcd83926d6c3cca/3bcd83926d6c3cca.m3u8",
    "backups": [
      "https://air.pc.cdn.bitgravity.com/air/live/pbaudio054/playlist.m3u8"
    ],
    "favicon": "",
    "tags": [
      "news talk",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Andhra Pradesh",
    "votes": 10
  },
  {
    "id": "32ee8080-f701-4f76-b8d2-baa4074436e0",
    "name": "Akashvani Hyderabad",
    "url": "https://radio.wavespb.com/live/1c701f7b70df2568/1c701f7b70df2568.m3u8",
    "favicon": "",
    "tags": [
      "news talk",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Telangana",
    "votes": 18
  },
  {
    "id": "0bd31dcf-37aa-40bf-a553-f155dedb3fe1",
    "name": "Akashvani Kothagudem",
    "url": "https://radio.wavespb.com/live/8416764ec0889597/8416764ec0889597.m3u8",
    "favicon": "",
    "tags": [
      "news talk",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Telangana",
    "votes": 6
  },
  {
    "id": "25eb6ac3-62c3-427a-a9d6-d6fc6c2d21cb",
    "name": "Akashvani Markapur",
    "url": "https://radio.wavespb.com/live/b11784e3b37b7620/b11784e3b37b7620.m3u8",
    "favicon": "",
    "tags": [
      "news talk",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Andhra Pradesh",
    "votes": 7
  },
  {
    "id": "1d4a8127-ab20-4064-97b7-364a950bf233",
    "name": "Akashvani Nizamabad",
    "url": "https://radio.wavespb.com/live/5d9989b5189a8f4a/5d9989b5189a8f4a.m3u8",
    "favicon": "",
    "tags": [
      "news talk",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Telangana",
    "votes": 5
  },
  {
    "id": "ca9e9a51-1639-46ec-852c-4ffad6b15e66",
    "name": "Akashvani Tirupati",
    "url": "https://radio.wavespb.com/live/1119aa26b4e9f653/1119aa26b4e9f653.m3u8",
    "favicon": "",
    "tags": [
      "news talk",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Andhra Pradesh",
    "votes": 10
  },
  {
    "id": "d48b22cc-999d-44cc-80c1-22aa1f665e96",
    "name": "Akashvani Visakhapatnam",
    "url": "https://radio.wavespb.com/live/8362d532bd498fd0/8362d532bd498fd0.m3u8",
    "favicon": "",
    "tags": [
      "news talk",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Andhra Pradesh",
    "votes": 18
  },
  {
    "id": "17adf752-cde5-45f3-a803-7ce15a60f849",
    "name": "Akashvani Warangal",
    "url": "https://radio.wavespb.com/live/deae7120a205bfff/deae7120a205bfff.m3u8",
    "favicon": "",
    "tags": [
      "news talk",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Telangana",
    "votes": 7
  },
  {
    "id": "b20ffe1c-edfa-4178-b4a8-268b5a5c13bf",
    "name": "ap 9 FM",
    "url": "https://stream.ap9fm.in/radio/8000/radio.mp3",
    "favicon": "",
    "tags": [
      "pop"
    ],
    "codec": "MP3",
    "bitrate": 128,
    "hls": false,
    "city": "guntur",
    "votes": 911
  },
  {
    "id": "fef53827-b49b-4115-b2d9-259f8f9ff705",
    "name": "FM Rainbow Hyderabad",
    "url": "https://radio.wavespb.com/live/3a02c5c035815bb9/3a02c5c035815bb9.m3u8",
    "favicon": "",
    "tags": [
      "fm rainbow",
      "music",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Telangana",
    "votes": 15
  },
  {
    "id": "54389073-cd87-4a18-8a40-c502a2762dca",
    "name": "FM Rainbow Vijayawada",
    "url": "https://radio.wavespb.com/live/bad174fd7eac38d0/bad174fd7eac38d0.m3u8",
    "favicon": "https://airdco.pc.cdn.bitgravity.com/images/fmrainvijayawada.jpg",
    "tags": [
      "fm rainbow",
      "music",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Andhra Pradesh",
    "votes": 19
  },
  {
    "id": "c5fd25fb-fcd0-4dc7-8b9d-0534d4ce496d",
    "name": "FM Rainbow Visakhapatnam",
    "url": "https://radio.wavespb.com/live/147314c8aedf4389/147314c8aedf4389.m3u8",
    "favicon": "",
    "tags": [
      "fm rainbow",
      "music",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Andhra Pradesh",
    "votes": 12
  },
  {
    "id": "a1ca3c43-6694-46e9-830c-aa3e6d9545ef",
    "name": "FM Simhapuri Nellore",
    "url": "https://radio.wavespb.com/live/8bc9175bb717c13b/8bc9175bb717c13b.m3u8",
    "favicon": "",
    "tags": [
      "fm rainbow",
      "music",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Andhra Pradesh",
    "votes": 4
  },
  {
    "id": "104dc6c9-bfe7-464b-bf4f-e485a921c109",
    "name": "Live FM",
    "url": "https://stream.aiir.com/dbv0rxpwp6ytv",
    "favicon": "",
    "tags": [],
    "codec": "AAC",
    "bitrate": 320,
    "hls": false,
    "city": "",
    "votes": 313
  },
  {
    "id": "fdc1a164-b561-4288-b315-7e7362644d86",
    "name": "Raagam AIR 24*7",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudioragam/hlspbaudioragam_Auto.m3u8",
    "favicon": "",
    "tags": [
      "carnatic",
      "hindustani"
    ],
    "codec": "AAC+",
    "bitrate": 32,
    "hls": true,
    "city": "National",
    "votes": 865
  },
  {
    "id": "c31a923e-7677-4a80-bd4b-b33c1f4440c7",
    "name": "Shaiva Lahari",
    "url": "https://radio.shaivam.org/listen/shaiva-lahari/radio.mp3",
    "favicon": "https://shaivam.org/images/shaivam-logo-2015.png",
    "tags": [
      "spirituals"
    ],
    "codec": "MP3",
    "bitrate": 128,
    "hls": false,
    "city": "Karnataka",
    "votes": 81
  },
  {
    "id": "b2de2f21-3619-4add-8e14-235c5589fcc1",
    "name": "SVBC TTD Radio",
    "url": "https://radio.mslivecdn.com:6278/stream",
    "favicon": "",
    "tags": [
      "bhakti",
      "devotional",
      "hindu",
      "svbc",
      "tirumala",
      "tirupati"
    ],
    "codec": "MP3",
    "bitrate": 128,
    "hls": false,
    "city": "Andhra Pradesh",
    "votes": 26
  },
  {
    "id": "f09ea3fb-35a3-4683-9655-81bce09c8996",
    "name": "Universal Health Radio (తెలుగు)",
    "url": "https://radio.universalhealthradio.org/uhr-te.mp3",
    "favicon": "https://universalhealthradio.org/favicon.png",
    "tags": [
      "cdc",
      "education",
      "fda",
      "health",
      "news",
      "public health"
    ],
    "codec": "MP3",
    "bitrate": 0,
    "hls": false,
    "city": "",
    "votes": 7
  },
  {
    "id": "585d5a8f-a080-44d0-8056-6305f7f7b857",
    "name": "VB Telugu Hyderabad",
    "url": "https://radio.wavespb.com/live/89969ad91f106dde/89969ad91f106dde.m3u8",
    "favicon": "",
    "tags": [
      "public radio",
      "vividh bharati"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Telangana",
    "votes": 27
  },
  {
    "id": "4d0ffd4f-ad19-4f8a-8327-cd2ff889f5d3",
    "name": "Vividh Bharati Telugu Vijayawada",
    "url": "https://radio.wavespb.com/live/0beac8e921bbfdbb/0beac8e921bbfdbb.m3u8",
    "favicon": "",
    "tags": [
      "public radio",
      "vividh bharati"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Andhra Pradesh",
    "votes": 25
  },
  {
    "id": "7c4a501a-e333-4e7d-b9ac-5e45af2679f8",
    "name": "Kadapa (AIR)",
    "url": "https://radio.wavespb.com/live/26ec521ec4f7c684/26ec521ec4f7c684.m3u8",
    "favicon": "",
    "tags": [
      "public radio",
      "news talk"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Andhra Pradesh",
    "votes": 0
  },
  {
    "id": "cdecb67d-64a6-4792-af7e-b8bf9f094315",
    "name": "Kurnool (AIR)",
    "url": "https://radio.wavespb.com/live/57d77b93b7580e24/57d77b93b7580e24.m3u8",
    "favicon": "",
    "tags": [
      "public radio",
      "news talk"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Andhra Pradesh",
    "votes": 0
  },
  {
    "id": "cc1b2ecc-a055-4cd3-a787-abd8da0b8fdb",
    "name": "Ilayaraja Hits Telugu",
    "url": "https://stream.zeno.fm/5bc5hwbsqg8uv",
    "favicon": "",
    "tags": [
      "telugu",
      "music"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": false,
    "city": "",
    "votes": 0
  },
  {
    "id": "2a546433-e2d2-4ab1-97c6-09f355fe2293",
    "name": "Telugu Top",
    "url": "https://stream.zeno.fm/rfrzu1lxw8atv",
    "favicon": "",
    "tags": [
      "telugu",
      "music"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": false,
    "city": "",
    "votes": 0
  },
  {
    "id": "63a5e9e3-734f-4ace-8492-c2d2a0b8f47c",
    "name": "Thaman Hits",
    "url": "https://stream.zeno.fm/de06kewa5p8uv",
    "favicon": "",
    "tags": [
      "telugu",
      "music"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": false,
    "city": "",
    "votes": 0
  },
  {
    "id": "603e882a-5f0a-45da-90bf-9e02c89349e0",
    "name": "Devi Sri Prasad Hits",
    "url": "https://stream.zeno.fm/tppw065skm0uv",
    "favicon": "",
    "tags": [
      "telugu",
      "music"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": false,
    "city": "",
    "votes": 0
  },
  {
    "id": "1bc498f0-86a6-4a36-b4ff-a4a5834eddfa",
    "name": "Mani Sharma Hits",
    "url": "https://stream.zeno.fm/r3bcfxtshm8uv",
    "favicon": "",
    "tags": [
      "telugu",
      "music"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": false,
    "city": "",
    "votes": 0
  },
  {
    "id": "e2dd6e37-2a62-4935-8a59-943c979eec34",
    "name": "Geet Radio",
    "url": "https://server.geetradio.com:8010/stream/1/",
    "favicon": "",
    "tags": [
      "music"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": false,
    "city": "",
    "votes": 0
  },
  {
    "id": "b55242ee-2081-4060-b89f-e8a4fe3bc977",
    "name": "TORi (TeluguOne Radio)",
    "url": "https://stream.teluguoneradio.com:8164/;stream/1",
    "favicon": "",
    "tags": [
      "telugu",
      "music"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": false,
    "city": "",
    "votes": 0
  },
  {
    "id": "fdf8b850-b9f2-436b-90c6-4a5e5a2ecff7",
    "name": "AIR Vijayawada",
    "url": "https://radio.wavespb.com/live/2d38e3dcb8d4e0a4/2d38e3dcb8d4e0a4.m3u8",
    "favicon": "",
    "tags": [
      "telugu",
      "public radio",
      "news talk"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Andhra Pradesh",
    "votes": 7
  },
  {
    "id": "c13f96f9-1b60-4da2-816c-8af0c933ada4",
    "name": "Vividh Bharati Hyderabad 102.8",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio034/playlist.m3u8",
    "favicon": "",
    "tags": [
      "telugu",
      "vividh bharati",
      "public radio"
    ],
    "codec": "AAC",
    "bitrate": 95,
    "hls": true,
    "city": "Telangana",
    "votes": 1188
  },
  {
    "id": "718119eb-299f-4bd4-92cc-ce73726221ea",
    "name": "AIR Telugu",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio141/hlspbaudio141_Auto.m3u8",
    "favicon": "",
    "tags": [
      "telugu",
      "public radio",
      "news talk"
    ],
    "codec": "AAC+",
    "bitrate": 32,
    "hls": true,
    "city": "Andhra Pradesh · Telangana",
    "votes": 240
  },
  {
    "id": "d13d3a84-24e6-4644-ab76-58863de0a157",
    "name": "FM Rainbow Bengaluru",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio031/playlist.m3u8",
    "favicon": "https://onlineradiohub.com/wp-content/uploads/2022/01/all-india-radio.jpg",
    "tags": [
      "kannada",
      "fm rainbow",
      "music",
      "public radio"
    ],
    "codec": "AAC",
    "bitrate": 95,
    "hls": true,
    "city": "Karnataka",
    "votes": 290
  },
  {
    "id": "0510988b-b95f-43a5-b9a7-4ab57ebf7e1d",
    "name": "FM Rainbow Chennai",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio022/playlist.m3u8",
    "favicon": "https://radiosindia.com/images/fmrainbowchennai.jpg",
    "tags": [
      "tamil",
      "fm rainbow",
      "music",
      "public radio"
    ],
    "codec": "AAC+",
    "bitrate": 78,
    "hls": true,
    "city": "Tamil Nadu",
    "votes": 314
  },
  {
    "id": "f2d3e6ea-9319-4e73-bac6-1c326fc7ae14",
    "name": "FM Rainbow Delhi",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio004/hlspbaudio00464kbps.m3u8",
    "favicon": "https://liveradios.in/wp-content/uploads/output-onlinepngtools-1-150x150.png",
    "tags": [
      "hindi",
      "fm rainbow",
      "music",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Delhi",
    "votes": 6743
  },
  {
    "id": "04b25c2b-854a-4c3d-a00a-2cb1eb0961d1",
    "name": "FM Rainbow Mumbai",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio008/hlspbaudio008_Auto.m3u8",
    "favicon": "",
    "tags": [
      "hindi",
      "fm rainbow",
      "music",
      "public radio"
    ],
    "codec": "AAC+",
    "bitrate": 32,
    "hls": true,
    "city": "Maharashtra",
    "votes": 2733
  },
  {
    "id": "055076b2-6995-4bb4-97c4-7ec36ab2819b",
    "name": "FM Rainbow Kolkata",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio058/hlspbaudio05864kbps.m3u8",
    "favicon": "https://onlineradiohub.com/wp-content/uploads/2024/02/akashvaniFMRainbowKolkata.jpg",
    "tags": [
      "bangla",
      "fm rainbow",
      "music",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "West Bengal",
    "votes": 1387
  },
  {
    "id": "daa8eddc-21fd-4481-b14d-7c87d8bf998d",
    "name": "FM Rainbow Kannada",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio027/hlspbaudio027_Auto.m3u8",
    "favicon": "",
    "tags": [
      "kannada",
      "fm rainbow",
      "music",
      "public radio"
    ],
    "codec": "AAC+",
    "bitrate": 32,
    "hls": true,
    "city": "Karnataka",
    "votes": 375
  },
  {
    "id": "8d0b0dcf-05fd-4073-8ec3-647462da78f9",
    "name": "FM Rainbow Puducherry",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio098/playlist.m3u8",
    "favicon": "https://radiosindia.com/images/fmrainbowpuducherry.jpg",
    "tags": [
      "tamil",
      "fm rainbow",
      "music",
      "public radio"
    ],
    "codec": "AAC",
    "bitrate": 119,
    "hls": true,
    "city": "Puducherry",
    "votes": 61
  },
  {
    "id": "8d7b47f3-8968-4cd5-a655-77b15fdbab98",
    "name": "FM Rainbow Tirunelveli",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio062/playlist.m3u8",
    "favicon": "https://radiosindia.com/images/fmrainbowtirunelveli.jpg",
    "tags": [
      "tamil",
      "fm rainbow",
      "music",
      "public radio"
    ],
    "codec": "MP3",
    "bitrate": 126,
    "hls": true,
    "city": "Tamil Nadu",
    "votes": 55
  },
  {
    "id": "a4ffabec-a162-4320-8cf2-049b8055b17a",
    "name": "AIR FM Gold Delhi",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio005/hlspbaudio00564kbps.m3u8",
    "favicon": "https://liveradios.in/wp-content/uploads/output-onlinepngtools-1-150x150.png",
    "tags": [
      "hindi",
      "fm gold",
      "music",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Delhi",
    "votes": 14052
  },
  {
    "id": "968d497a-ab13-4a65-905b-4e2c50d13cc0",
    "name": "AIR FM Gold Chennai",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio021/chunklist.m3u8",
    "favicon": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTr1u48y8Icyu65A9PXWsBMWVXPWfYTEEDzRudk5akMlt1OgLx2RpaoQyVi",
    "tags": [
      "tamil",
      "fm gold",
      "music",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Tamil Nadu",
    "votes": 37
  },
  {
    "id": "f993443f-83c3-49e5-8b1d-7368088ba690",
    "name": "AIR FM Gold Kolkata",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio057/hlspbaudio05764kbps.m3u8",
    "favicon": "",
    "tags": [
      "bangla",
      "fm gold",
      "music",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "West Bengal",
    "votes": 603
  },
  {
    "id": "68d00a44-200c-4c82-b17f-18d777f3b2ee",
    "name": "Vividh Bharati",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio001/playlist.m3u8",
    "favicon": "https://onlineradiohub.com/wp-content/uploads/2023/02/vividh-bharati.jpg",
    "tags": [
      "hindi",
      "vividh bharati",
      "public radio"
    ],
    "codec": "AAC",
    "bitrate": 93,
    "hls": true,
    "city": "National",
    "votes": 6641
  },
  {
    "id": "800ebe45-0d3f-4f06-a4a7-63b4450ee460",
    "name": "Vividh Bharati Chennai",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio024/playlist.m3u8",
    "favicon": "https://radiosindia.com/images/vividhbharathi.jpg",
    "tags": [
      "tamil",
      "vividh bharati",
      "public radio"
    ],
    "codec": "AAC+",
    "bitrate": 79,
    "hls": true,
    "city": "Tamil Nadu",
    "votes": 205
  },
  {
    "id": "ad1abfce-9ac9-4187-88e9-d6be60344f25",
    "name": "Vividh Bharati Bengaluru",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio026/hlspbaudio026_Auto.m3u8",
    "favicon": "https://onlineradiohub.com/wp-content/uploads/2022/01/vividh-bharati-air.jpg",
    "tags": [
      "kannada",
      "vividh bharati",
      "public radio"
    ],
    "codec": "AAC+",
    "bitrate": 32,
    "hls": true,
    "city": "Karnataka",
    "votes": 579
  },
  {
    "id": "de87b1e5-9108-4e1f-a602-53af7547ca8a",
    "name": "AIR News 24x7",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio002/hlspbaudio002_Auto.m3u8",
    "favicon": "https://onlineradiohub.com/wp-content/uploads/2023/06/air-radio-news-24-7.jpg",
    "tags": [
      "hindi",
      "news talk",
      "public radio"
    ],
    "codec": "AAC+",
    "bitrate": 32,
    "hls": true,
    "city": "National",
    "votes": 3417
  },
  {
    "id": "1f23e9d6-0a04-4a8b-88e2-69587f9126c1",
    "name": "AIR Urdu",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio006/hlspbaudio00632kbps.m3u8",
    "favicon": "",
    "tags": [
      "urdu",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "National",
    "votes": 1153
  },
  {
    "id": "103f450b-e578-414c-ab14-f44a222ecd74",
    "name": "AIR Tamil",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio025/playlist.m3u8",
    "favicon": "",
    "tags": [
      "tamil",
      "public radio"
    ],
    "codec": "AAC+",
    "bitrate": 78,
    "hls": true,
    "city": "Tamil Nadu",
    "votes": 1645
  },
  {
    "id": "50bfa5fb-da60-4498-b3ef-a680f1e17e62",
    "name": "AIR Malayalam",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio230/playlist.m3u8",
    "favicon": "",
    "tags": [
      "malayalam",
      "public radio"
    ],
    "codec": "AAC",
    "bitrate": 94,
    "hls": true,
    "city": "Kerala",
    "votes": 2718
  },
  {
    "id": "c9194192-7a4a-4521-bbdc-d62ec97357c7",
    "name": "AIR Bengaluru",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio030/hlspbaudio030_Auto.m3u8",
    "favicon": "https://onlineradiohub.com/wp-content/uploads/2023/02/air-bangalore.jpg",
    "tags": [
      "kannada",
      "public radio",
      "news talk"
    ],
    "codec": "AAC+",
    "bitrate": 32,
    "hls": true,
    "city": "Karnataka",
    "votes": 230
  },
  {
    "id": "10664ae1-0e7c-4c8d-92d4-98af67f0b20f",
    "name": "AIR Punjabi",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio138/playlist.m3u8",
    "favicon": "https://onlineradiohub.com/wp-content/uploads/2022/01/all-india-radio.jpg",
    "tags": [
      "punjabi",
      "public radio"
    ],
    "codec": "MP3",
    "bitrate": 126,
    "hls": true,
    "city": "Punjab",
    "votes": 234
  },
  {
    "id": "e6679bff-c3bc-4069-8175-71aac8ffeed8",
    "name": "AIR Kozhikode Real FM",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio083/playlist.m3u8",
    "favicon": "",
    "tags": [
      "malayalam",
      "public radio",
      "music"
    ],
    "codec": "AAC",
    "bitrate": 129,
    "hls": true,
    "city": "Kerala",
    "votes": 1015
  },
  {
    "id": "ef86293f-ff84-4b91-84f4-5912c177ec0c",
    "name": "AIR Kodai FM",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio051/chunklist.m3u8",
    "favicon": "https://liveradios.in/wp-content/uploads/output-onlinepngtools-1-150x150.png",
    "tags": [
      "tamil",
      "public radio",
      "music"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Tamil Nadu",
    "votes": 698
  },
  {
    "id": "438f7cd3-898c-4ba4-837d-3a8ab6808ebf",
    "name": "AIR Madurai FM",
    "url": "https://air.pc.cdn.bitgravity.com/air/live/pbaudio126/chunklist.m3u8",
    "favicon": "",
    "tags": [
      "tamil",
      "public radio",
      "music"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Tamil Nadu",
    "votes": 459
  },
  {
    "id": "97715bbd-5cf1-451f-ad2b-6f43f31d7768",
    "name": "AIR Kolkata Geetanjali",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio055/hlspbaudio05564kbps.m3u8",
    "favicon": "https://prasarbharati.gov.in/wp-content/uploads/2020/04/cropped-pblogo-180x180.png",
    "tags": [
      "bangla",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "West Bengal",
    "votes": 2721
  },
  {
    "id": "7b29b134-7964-4c93-8c48-fd0bd258cd4b",
    "name": "AIR Akashvani Maitree",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio245/hlspbaudio24564kbps.m3u8",
    "favicon": "https://prasarbharati.gov.in/wp-content/uploads/2020/04/cropped-pblogo-180x180.png",
    "tags": [
      "bangla",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "West Bengal",
    "votes": 2372
  },
  {
    "id": "04213783-ea30-4b6b-9deb-e83d0621f2fc",
    "name": "Akashvani Asmita Vahini",
    "url": "https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio010/hlspbaudio010_Auto.m3u8",
    "favicon": "https://radiosindia.com/images/favicon.ico",
    "tags": [
      "marathi",
      "public radio"
    ],
    "codec": "AAC+",
    "bitrate": 32,
    "hls": true,
    "city": "Maharashtra",
    "votes": 514
  },
  {
    "id": "06d444be-52ab-4be4-bd81-68a7e707703b",
    "name": "AIR Coimbatore FM",
    "url": "https://radio.wavespb.com/live/3622d8d5aa1809b2/3622d8d5aa1809b2.m3u8",
    "favicon": "https://prasarbharati.gov.in/wp-content/uploads/2024/03/Logo.png",
    "tags": [
      "tamil",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Tamil Nadu",
    "votes": 2
  },
  {
    "id": "c733be60-9eb4-47a3-bd67-02520bb27efb",
    "name": "Akashvani Kochi Main",
    "url": "https://radio.wavespb.com/live/70400e7510e87cdf/70400e7510e87cdf.m3u8",
    "favicon": "",
    "tags": [
      "malayalam",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Kerala",
    "votes": 5
  },
  {
    "id": "2495054d-bdde-44d7-bbf3-d8badd0cad22",
    "name": "Akashvani Kannur",
    "url": "https://radio.wavespb.com/live/b82c91a395fc4a7d/b82c91a395fc4a7d.m3u8",
    "favicon": "",
    "tags": [
      "malayalam",
      "public radio"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Kerala",
    "votes": 4
  },
  {
    "id": "47bd7147-2726-4183-837c-07e4fc7f43eb",
    "name": "Radio Gyansthali 89.6",
    "url": "https://streamasiacdn.atc-labs.com/gyansthali.aac",
    "favicon": "",
    "tags": [
      "hindi",
      "education",
      "campus"
    ],
    "codec": "AAC+",
    "bitrate": 96,
    "hls": false,
    "city": "Uttar Pradesh",
    "votes": 150
  },
  {
    "id": "c4dbdaab-dce9-4f2a-a7d4-cfe50bed4dbf",
    "name": "Universal Health Radio (हिन्दी)",
    "url": "https://radio.universalhealthradio.org/uhr-hi.mp3",
    "favicon": "https://universalhealthradio.org/favicon.png",
    "tags": [
      "hindi",
      "education",
      "health"
    ],
    "codec": "MP3",
    "bitrate": 0,
    "hls": false,
    "city": "",
    "votes": 1
  },
  {
    "id": "77349290-00cb-43dc-b6f3-b09615202350",
    "name": "Universal Health Radio (தமிழ்)",
    "url": "https://radio.universalhealthradio.org/uhr-ta.mp3",
    "favicon": "https://universalhealthradio.org/favicon.png",
    "tags": [
      "tamil",
      "education",
      "health"
    ],
    "codec": "MP3",
    "bitrate": 0,
    "hls": false,
    "city": "",
    "votes": 4
  },
  {
    "id": "e0dcbcd1-a426-462a-83cb-2f3807c2dc0b",
    "name": "Universal Health Radio (বাংলা)",
    "url": "https://radio.universalhealthradio.org/uhr-bn.mp3",
    "favicon": "https://universalhealthradio.org/favicon.png",
    "tags": [
      "bengali",
      "education",
      "health"
    ],
    "codec": "MP3",
    "bitrate": 0,
    "hls": false,
    "city": "",
    "votes": 56
  },
  {
    "id": "d9bbea87-9051-45cb-abe6-8992a7a76cf1",
    "name": "Universal Health Radio (العربية)",
    "url": "https://radio.universalhealthradio.org/uhr-ar.mp3",
    "favicon": "https://universalhealthradio.org/favicon.png",
    "tags": [
      "arabic",
      "education",
      "health"
    ],
    "codec": "MP3",
    "bitrate": 0,
    "hls": false,
    "city": "",
    "votes": 60
  },
  {
    "id": "ce5a4a02-88bb-4e79-809e-63f971059bfe",
    "name": "DepEd Radio Learning English",
    "url": "https://voa-ingest.akamaized.net/hls/live/2035234/160_342L/playlist.m3u8",
    "favicon": "https://upload.wikimedia.org/wikipedia/commons/4/4a/Depedtvlogo.png",
    "tags": [
      "english",
      "education",
      "learning"
    ],
    "codec": "AAC",
    "bitrate": 140,
    "hls": true,
    "city": "Philippines",
    "votes": 438
  },
  {
    "id": "140cbc06-7365-40c8-b81e-564f55e7f290",
    "name": "RTHK Radio 5 (Education & Culture)",
    "url": "https://rthkradio5-live.akamaized.net/hls/live/2040081/radio5/master.m3u8",
    "favicon": "",
    "tags": [
      "cantonese",
      "education",
      "culture"
    ],
    "codec": "AAC",
    "bitrate": 70,
    "hls": true,
    "city": "Hong Kong",
    "votes": 634
  },
  {
    "id": "0cb4f6de-8e44-11e8-aa66-52543be04c81",
    "name": "History Radio",
    "url": "https://stream.radiojar.com/6bmecgg3wd5tv",
    "favicon": "https://historyradio.org/wp-content/uploads/2020/08/cropped-favicon-hist-180x180.png",
    "tags": [
      "english",
      "education",
      "history"
    ],
    "codec": "MP3",
    "bitrate": 0,
    "hls": false,
    "city": "",
    "votes": 2741
  },
  {
    "id": "28c77f6f-3fb6-4bf0-b95f-41480fb7716a",
    "name": "CCTV-10 Science & Education",
    "url": "https://piccpndali.v.myalicdn.com/audio/cctv10_2.m3u8",
    "favicon": "",
    "tags": [
      "chinese",
      "education",
      "science"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "China",
    "votes": 891
  },
  {
    "id": "6c1f80e9-aac5-4c59-b7e8-16743a02650d",
    "name": "Henan Education Radio",
    "url": "https://stream.hndt.com/live/jiaoyu/playlist.m3u8",
    "favicon": "",
    "tags": [
      "chinese",
      "education"
    ],
    "codec": "AAC",
    "bitrate": 64,
    "hls": true,
    "city": "China",
    "votes": 94
  },
  {
    "id": "145a7255-d41a-46c6-a796-c33fbb61f02e",
    "name": "freeCodeCamp Code Radio",
    "url": "https://coderadio-admin-v2.freecodecamp.org/listen/coderadio/radio.mp3",
    "favicon": "",
    "tags": [
      "english",
      "coding",
      "tech",
      "music for coding"
    ],
    "codec": "MP3",
    "bitrate": 128,
    "hls": false,
    "city": "Worldwide",
    "votes": 0
  },
  {
    "id": "f4694c29-4969-45cd-8f2a-c92e017fe212",
    "name": "Bloomberg Radio New York",
    "url": "https://playerservices.streamtheworld.com/api/livestream-redirect/WBBRAMAAC.aac",
    "favicon": "",
    "tags": [
      "english",
      "business news",
      "finance"
    ],
    "codec": "AAC+",
    "bitrate": 32,
    "hls": false,
    "city": "New York, USA",
    "votes": 0
  },
  {
    "id": "21627d51-ced8-4c96-9d7a-393dde1176c2",
    "name": "Bloomberg Radio 99.1",
    "url": "https://playerservices.streamtheworld.com/api/livestream-redirect/WBBRDCAAC.aac",
    "favicon": "",
    "tags": [
      "english",
      "business news",
      "finance"
    ],
    "codec": "AAC+",
    "bitrate": 32,
    "hls": false,
    "city": "Washington DC, USA",
    "votes": 0
  },
  {
    "id": "cbcece28-2b9a-498a-ae24-11e464d11302",
    "name": "BNN Bloomberg Audio",
    "url": "https://playerservices.streamtheworld.com/api/livestream-redirect/TV_BNNAAC.aac",
    "favicon": "",
    "tags": [
      "english",
      "business news",
      "finance"
    ],
    "codec": "AAC+",
    "bitrate": 40,
    "hls": false,
    "city": "Canada",
    "votes": 0
  },
  {
    "id": "3d63c269-b388-42f3-9684-d86f79ff561c",
    "name": "Al Jazeera English",
    "url": "https://live-hls-audio-web-aje.getaj.net/VOICE-AJE/01.m3u8",
    "favicon": "",
    "tags": [
      "english",
      "news",
      "business news"
    ],
    "codec": "UNKNOWN",
    "bitrate": 0,
    "hls": true,
    "city": "Qatar",
    "votes": 0
  }
]

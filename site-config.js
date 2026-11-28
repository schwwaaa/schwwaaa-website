/* SCHWWAAA CONTROLS — edit these values, then refresh the site. */
window.SCHWWAAA_CONFIG = {
  broadcast: {
    live: false, // true = LIVE! / WATCH NOW; false = UP NEXT! / events
    liveText: 'WE ARE LIVE! ✦ THE SCHWWAAA SIGNAL IS ON THE AIR ✦ WATCH NOW!',
    destinationUrl: 'https://live.schwwaaa.net', // click anywhere on the banner (live OR upcoming)
    upcomingText: 'Videosync Fundraiser LIVE December 4th',
  },
  corporateDreams: {
    // Six locally hosted, looping channel GIFs. A different one appears on every reload.
    // To replace them, add a GIF to assets/tv/ and edit the matching filename here.
    loops: [
      'assets/tv/dreams-01-signal-garden.gif',
      'assets/tv/dreams-02-chroma-parade.gif',
      'assets/tv/dreams-03-glitch-city.gif',
      'assets/tv/dreams-04-portal-worms.gif',
      'assets/tv/dreams-05-feedback-machine.gif',
      'assets/tv/dreams-06-cosmic-transmission.gif',
    ],
  },
  membership: {
    // The existing Become a Member video. Supports YouTube URLs and local .mp4/.webm files.
    // YouTube may restrict embedding; the OPEN VIDEO link provides a fallback.
    videoUrl: 'https://www.youtube.com/watch?v=e7QLoMve8BE',
  },
  contact: {
    // Contact page (/contact/). Full setup steps: CONTACT.md
    // Messages are saved as responses in this Google Form. The entry numbers match its questions.
    googleForm: {
      id: '1FAIpQLSev6QFhC28NCI8HGsEuKnCw_DWmiZBHrvsoRzMkidKssJRJ2g',
      // topic: the entry number of a "What's this about?" question. While empty, the topic is
      // written at the top of the message instead.
      fields: { name: 'entry.1580295316', email: 'entry.1382779836', message: 'entry.1740828291', topic: 'entry.1620273792' },
    },
    // Cloudflare Turnstile "are you human" box. Paste the SITE key (public). Empty = no box.
    // Never put the SECRET key in this file.
    turnstileSiteKey: '0x4AAAAAAGWgyQgAz0uYMgQJ',
    // Where the box is checked on the server before the message is saved (workers/contact-form.js).
    // Used only when a site key is set above. Needs Cloudflare hosting and the TURNSTILE_SECRET secret.
    verifyEndpoint: '/api/contact',
    // Optional address shown on the page, and used if the form is ever unavailable.
    email: '',
  },
  newsletter: {
    action: '', // real HTTPS provider form URL; signup is disabled until set
    method: 'POST',
    emailField: 'email',
  },
};

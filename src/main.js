import './style.css';
import runningevents from './events.json';

(function () {
    const navbar = document.querySelector('.nav');
    const navtoggle = document.querySelector('.toggle');
    const themetoggle = document.querySelector('.themetoggle');
    const navlinks = document.querySelectorAll('.links a[href^="#"]');


    // populate the sections with the icons
    const herolinkscontainer = document.querySelector("#herolinkscontainer")
    const sections = [
        { name: "Events", href: "#events", icon: "event-check" },
        {name: "Clubs", href: "#clubs", icon: "clubs" },
        {name: "Personal info", href: "#auth", icon: "profile" },
        {name: "HCB", href: "#hcb", icon: "bank" },
        {name: "Track time", href: "#coding-time", icon: "timer" }
    ]
    sections.forEach((section) => {
        herolinkscontainer.innerHTML += `
            <a class="herolink" href="${section.href}">
                <img src="https://icons.hackclub.com/api/icons/white/${section.icon}" class="herolinkicon">
                <div class="herolinkdesc">
                    <p>${section.name}</p>
                    <img src="https://icons.hackclub.com/api/icons/white/right-caret" class="herolinkdescicon">
                </div>
            </a>
        `
    })

    function openlinksinnewtab(root) {
        const scope = root || document;
        const links = scope.querySelectorAll('a[href]:not([href^="#"])');

        links.forEach(function (link) {
            link.setAttribute('target', '_blank');

            const href = link.getAttribute('href') || '';
            if (/^https?:\/\//i.test(href)) {
                link.setAttribute('rel', 'noopener noreferrer');
            }
        });
    }

    openlinksinnewtab(document);

    function updatethemetogglebutton() {
        if (!themetoggle) return;

        const isdarktheme = document.body.classList.contains('dark-theme');
        themetoggle.innerHTML = isdarktheme ? ' <img src="https://icons.hackclub.com/api/icons/white/sun" class="toggleicon">' : ' <img src="https://icons.hackclub.com/api/icons/black/moon" class="toggleicon">';
        themetoggle.setAttribute('aria-label', isdarktheme ? 'Switch to light mode' : 'Switch to dark mode');
        themetoggle.setAttribute('title', isdarktheme ? 'Switch to light mode' : 'Switch to dark mode');
    }

    const savedtheme = localStorage.getItem('theme');
    if (savedtheme === 'dark') {
        document.body.classList.add('dark-theme');
    }

    updatethemetogglebutton();

    if (themetoggle) {
        themetoggle.addEventListener('click', function () {
            document.body.classList.toggle('dark-theme');
            const active_theme = document.body.classList.contains('dark-theme') ? 'dark' : 'light';
            localStorage.setItem('theme', active_theme);
            updatethemetogglebutton();
        });
    }

    if (navbar && navtoggle) {
        navtoggle.addEventListener('click', function () {
            const isexpanded = navtoggle.getAttribute('aria-expanded') === 'true';
            navtoggle.setAttribute('aria-expanded', String(!isexpanded));
            navbar.classList.toggle('menuopen', !isexpanded);
        });

        document.addEventListener('click', function (event) {
            const clickedinsidenav = navbar.contains(event.target);
            if (!clickedinsidenav && navbar.classList.contains('menuopen')) {
                navbar.classList.remove('menuopen');
                navtoggle.setAttribute('aria-expanded', 'false');
            }
        });

        window.addEventListener('resize', function () {
            if (window.innerWidth > 900 && navbar.classList.contains('menuopen')) {
                navbar.classList.remove('menuopen');
                navtoggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    navlinks.forEach(function (link) {
        link.addEventListener('click', function (event) {
            const targetid = link.getAttribute('href');
            if (!targetid || targetid === '#') return;

            const target = document.querySelector(targetid);
            if (!target) return;

            event.preventDefault();
            const navheight = navbar ? navbar.offsetHeight : 0;
            const top = target.getBoundingClientRect().top + window.pageYOffset - navheight - 8;

            window.scrollTo({
                top: Math.max(top, 0),
                behavior: 'smooth'
            });

            if (navbar && navtoggle) {
                navbar.classList.remove('menuopen');
                navtoggle.setAttribute('aria-expanded', 'false');
            }
        });
    });

    const searchinput = document.getElementById('eventsearch');
    const statustext = document.getElementById('eventsearchstatus');
    const eventsgrid = document.getElementById('eventsgrid');

    if (!searchinput || !statustext || !eventsgrid) return;

    // Only programs that are currently running (see scripts/sync-events.mjs).
    // Logos are downloaded to public/events/ and help channels are mapped by the sync script.
    // Programs without a logo show a letter instead.
    const events = runningevents.map((e) => ({
        name: e.name,
        website: e.url,
        helplink: e.helpLink || e.link,
        helpchannel: e.helpChannel || e.channel,
        image: e.logo,
    }));

    function rendereventcard(event) {
        const iconmarkup = event.image
            ? `<img src="${event.image}" alt="${event.name} logo" class="eventimg" loading="lazy" />`
            : `<span class="eventfallback" aria-hidden="true">${event.name.slice(0, 1)}</span>`;

        return `
            <div class="eventcard card interactive">
                <a class="eventmain" href="${event.website}">
                    <span class="eventicon" aria-hidden="true">${iconmarkup}</span>
                    <h3>${event.name}</h3>
                </a>
                <a class="eventchannel pill" href="${event.helplink}">${event.helpchannel}</a>
            </div>
        `;
    }

    eventsgrid.innerHTML = events.map(rendereventcard).join('');
    openlinksinnewtab(eventsgrid);

    const eventcards = Array.from(eventsgrid.querySelectorAll('.eventcard'));

    const totalcards = eventcards.length;

    function updatesearch() {
        const query = searchinput.value.trim().toLowerCase();
        let visiblecount = 0;

        eventcards.forEach((card) => {
            const eventname = card.querySelector('h3')?.textContent?.toLowerCase() || '';
            const channelname = card.querySelector('.eventchannel')?.textContent?.toLowerCase() || '';
            const haystack = `${eventname} ${channelname}`;
            const ismatch = query === '' || haystack.includes(query);

            card.hidden = !ismatch;
            if (ismatch) visiblecount += 1;
        });

        if (query === '') {
            statustext.textContent = 'Showing all channels';
            return;
        }

        if (visiblecount === 0) {
            statustext.textContent = `No channels found for "${query}"`;
            return;
        }

        statustext.textContent = `Showing ${visiblecount} of ${totalcards} channels`;
    }

    searchinput.addEventListener('input', updatesearch);
    updatesearch();
})();

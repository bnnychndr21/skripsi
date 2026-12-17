<!DOCTYPE html>
<html lang="id">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="theme-color" content="#f7f4ed">
        <title>Cafe Dejavu</title>
        <style>k
            :root {
                color-scheme: light;
                font-family: "Segoe UI", "Helvetica Neue", sans-serif;
                color: #30291f;
                background: #f7f4ed;
                font-synthesis: none;
                text-rendering: optimizeLegibility;
                -webkit-font-smoothing: antialiased;
                -moz-osx-font-smoothing: grayscale;
            }

            * {
                box-sizing: border-box;
            }

            body {
                min-width: 320px;
                min-height: 100vh;
                margin: 0;
            }

            a {
                color: inherit;
                text-decoration: none;
            }

            .page {
                width: min(1120px, calc(100% - 48px));
                margin: 0 auto;
            }

            .topbar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                min-height: 88px;
                border-bottom: 1px solid #e8e1d5;
            }

            .brand {
                display: inline-flex;
                align-items: center;
                gap: 12px;
                font-size: 15px;
                font-weight: 700;
                letter-spacing: -0.02em;
            }

            .brand-mark {
                display: grid;
                width: 38px;
                height: 38px;
                place-items: center;
                border-radius: 50%;
                background: #513c2a;
                color: #fffaf1;
                font-family: Georgia, serif;
                font-size: 19px;
                font-weight: 400;
            }

            .location {
                color: #766b5d;
                font-size: 13px;
            }

            .hero {
                display: grid;
                min-height: min(650px, calc(100vh - 89px));
                grid-template-columns: 1.05fr 0.95fr;
                align-items: center;
                gap: 56px;
                padding: 64px 0 76px;
            }

            .eyebrow {
                margin: 0 0 22px;
                color: #8a6743;
                font-size: 12px;
                font-weight: 700;
                letter-spacing: 0.16em;
                text-transform: uppercase;
            }

            h1 {
                max-width: 590px;
                margin: 0;
                font-family: Georgia, "Times New Roman", serif;
                font-size: clamp(44px, 6vw, 72px);
                font-weight: 400;
                letter-spacing: -0.055em;
                line-height: 1.04;
            }

            .intro {
                max-width: 420px;
                margin: 24px 0 30px;
                color: #766b5d;
                font-size: 16px;
                line-height: 1.8;
            }

            .button {
                display: inline-flex;
                min-height: 48px;
                align-items: center;
                gap: 20px;
                padding: 0 20px;
                border-radius: 4px;
                background: #513c2a;
                color: #fffaf1;
                font-size: 14px;
                font-weight: 600;
                transition: background-color 160ms ease, transform 160ms ease;
            }

            .button:hover {
                transform: translateY(-2px);
                background: #39291d;
            }

            .button:focus-visible,
            .brand:focus-visible {
                outline: 3px solid #bd8b54;
                outline-offset: 4px;
            }

            .artwork {
                position: relative;
                display: grid;
                min-height: 390px;
                place-items: center;
                overflow: hidden;
                border-radius: 48% 48% 6px 6px;
                background: #e9dfcf;
            }

            .artwork::before,
            .artwork::after {
                position: absolute;
                border: 1px solid rgb(81 60 42 / 12%);
                border-radius: 50%;
                content: "";
            }

            .artwork::before {
                width: 310px;
                height: 310px;
            }

            .artwork::after {
                width: 390px;
                height: 390px;
            }

            .cup {
                position: relative;
                z-index: 1;
                width: min(68%, 270px);
                filter: drop-shadow(0 22px 18px rgb(61 43 27 / 14%));
            }

            .about {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 24px;
                padding: 22px 0 30px;
                border-top: 1px solid #e8e1d5;
                color: #766b5d;
                font-size: 13px;
            }

            .about strong {
                color: #513c2a;
                font-weight: 600;
            }

            @media (max-width: 720px) {
                .page {
                    width: min(100% - 36px, 520px);
                }

                .topbar {
                    min-height: 72px;
                }

                .hero {
                    min-height: auto;
                    grid-template-columns: 1fr;
                    gap: 38px;
                    padding: 58px 0 48px;
                }

                h1 {
                    max-width: 500px;
                    font-size: clamp(44px, 12vw, 62px);
                }

                .intro {
                    margin: 18px 0 24px;
                    font-size: 15px;
                }

                .artwork {
                    min-height: 290px;
                    border-radius: 46% 46% 6px 6px;
                }

                .artwork::before {
                    width: 240px;
                    height: 240px;
                }

                .artwork::after {
                    width: 310px;
                    height: 310px;
                }

                .about {
                    align-items: flex-start;
                    flex-direction: column;
                    gap: 8px;
                    padding-top: 18px;
                }
            }

            @media (prefers-reduced-motion: reduce) {
                *,
                *::before,
                *::after {
                    scroll-behavior: auto !important;
                    transition-duration: 0.01ms !important;
                }
            }
        </style>
    </head>
    <body>
        <div class="page">
            <header class="topbar">
                <a class="brand" href="#beranda" aria-label="Cafe Dejavu, beranda">
                    <span class="brand-mark" aria-hidden="true">D</span>
                    <span>Cafe Dejavu</span>
                </a>
                <span class="location">Jambi, Indonesia</span>
            </header>

            <main id="beranda">
                <section class="hero" aria-labelledby="hero-title">
                    <div class="hero-copy">
                        <p class="eyebrow">Tempat singgah, rasa yang tinggal</p>
                        <h1 id="hero-title">Secangkir jeda di tengah harimu.</h1>
                        <p class="intro">
                            Nikmati kopi, obrolan, dan suasana nyaman di Cafe Dejavu.
                            Kami menyiapkan tempat sederhana untuk momen yang berarti.
                        </p>
                        <a class="button" href="#tentang">
                            Kenali Cafe Dejavu
                            <span aria-hidden="true">→</span>
                        </a>
                    </div>

                    <div class="artwork" aria-hidden="true">
                        <svg class="cup" viewBox="0 0 280 300" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M92 66C92 47 108 40 108 20M140 66C140 47 156 40 156 20M188 66C188 47 204 40 204 20" stroke="#96785B" stroke-width="5" stroke-linecap="round"/>
                            <path d="M45 95H207V181C207 223 173 257 131 257H121C79 257 45 223 45 181V95Z" fill="#FFF9EF"/>
                            <path d="M207 116H226C246 116 262 132 262 152C262 172 246 188 226 188H207" stroke="#FFF9EF" stroke-width="17"/>
                            <path d="M57 108H195V177C195 213 166 242 130 242H122C86 242 57 213 57 177V108Z" fill="#B98450"/>
                            <path d="M57 108H195V124H57V108Z" fill="#513C2A"/>
                            <ellipse cx="126" cy="271" rx="100" ry="15" fill="#D6C5AD"/>
                            <ellipse cx="126" cy="266" rx="100" ry="15" fill="#F5EBDD"/>
                        </svg>
                    </div>
                </section>

                <section class="about" id="tentang" aria-label="Tentang Cafe Dejavu">
                    <strong>Kopi yang hangat. Suasana yang akrab.</strong>
                    <span>Temukan momen santaimu di Jambi.</span>
                </section>
            </main>
        </div>
    </body>
</html>

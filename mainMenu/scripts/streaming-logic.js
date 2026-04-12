/*
Ce fichier a été généré en regroupant plusieurs scripts du projet Vega. 
Le système de streaming de cette application est dynamique : il télécharge des scripts 
despuis un dépôt distant (https://github.com/Zenda-Cross/vega-providers) puis exécute 
ce code en lui fournissant les fonctions et "extracteurs" présents dans ce fichier.
Ce fichier contient donc le cœur de la logique d extraction qui est fournie aux scripts distants.
*/
(function(window) {
    'use strict';

    if (!window.axios || !window.cheerio) {
        console.error('Axios and Cheerio must be loaded before streaming-logic.js');
        return;
    }

    const axios = window.axios;
    const cheerio = window.cheerio;
    const PROXY_URL = 'https://cors-anywhere.herokuapp.com/';

    const proxiedAxios = axios.create({
        baseURL: PROXY_URL,
        headers: { 'X-Requested-With': 'XMLHttpRequest' }
    });
    
    const headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36',
        'Referer': 'https://vidlink.pro/' // Default referer
    };

    // =====================================================================================
    // Contenu de : vega-app/src/lib/providers/gofileExtracter.ts
    // =====================================================================================
    async function gofileExtracter(id) {
        try {
            const gofileRes = await proxiedAxios.get('https://gofile.io/d/' + id);
            const genAccountres = await proxiedAxios.post('https://api.gofile.io/accounts');
            const token = genAccountres.data.data.token;
            console.log('gofile token', token);

            const wtRes = await proxiedAxios.get('https://gofile.io/dist/js/global.js');
            const wt = wtRes.data.match(/appdata.wt\s*=\s*["']([^"']+)["']/)[1];
            console.log('gofile wt', wt);

            const res = await proxiedAxios.get(
            `https://api.gofile.io/contents/${id}?wt=${wt}`,
            {
                headers: {
                Authorization: `Bearer ${token}`,
                },
            },
            );
            const oId = Object.keys(res.data.data.children)[0];
            console.log('gofile extracter', res.data.data.children[oId].link);
            const link = res.data.data.children[oId].link;
            return {
            link,
            token,
            };
        } catch (e) {
            console.log('gofile extracter err', e);
            return {
            link: '',
            token: '',
            };
        }
    }

    // =====================================================================================
    // Contenu de : vega-app/src/lib/providers/superVideoExtractor.ts
    // =====================================================================================
    async function superVideoExtractor(data) {
        try {
            var functionRegex = /eval\(function\((.*?)\)\{.*?return p\}.*?\('(.*?)'\.split/;
            var match = functionRegex.exec(data);
            let p = '';
            if (match) {
                var encodedString = match[2];
                p = encodedString.split("',36,")[0].trim();
                let a = 36;
                let c = encodedString.split("',36,")[1].slice(2).split('|').length;
                let k = encodedString.split("',36,")[1].slice(2).split('|');
                while (c--) {
                    if (k[c]) {
                        var regex = new RegExp('\\b' + c.toString(a) + '\\b', 'g');
                        p = p.replace(regex, k[c]);
                    }
                }
            } else {
            console.log('No match found');
            }
            const streamUrl = p?.match(/file:\s*"([^"]+\.m3u8[^"]*)"/)?. [1];
            console.log('streamUrl:', streamUrl);
            return streamUrl || '';
        } catch (err) {
            console.error('SuperVideoExtractor Error:', err);
            return '';
        }
    }

    // =====================================================================================
    // Contenu de : vega-app/src/lib/providers/hubcloudExtractor.ts
    // =====================================================================================
    const decode = function (value) {
      if (value === undefined) {
        return '';
      }
      return atob(value.toString());
    };

    async function hubcloudExtracter(link, signal) {
        try {
            console.log('hubcloudExtracter', link);
            const streamLinks = [];
            const baseUrl = link.split('/').slice(0, 3).join('/');

            const vLinkRes = await proxiedAxios.get(link, {headers, signal});
            const vLinkText = vLinkRes.data;
            const $vLink = cheerio.load(vLinkText);
            const vLinkRedirect = vLinkText.match(/var\s+url\s*=\s*'([^']+)';/) || [];
            let vcloudLink =
            decode(vLinkRedirect[1]?.split('r=')?.[1]) ||
            vLinkRedirect[1] ||
            $vLink('.fa-file-download.fa-lg').parent().attr('href') ||
            link;
            console.log('vcloudLink', vcloudLink);
            if (vcloudLink?.startsWith('/')) {
            vcloudLink = `${baseUrl}${vcloudLink}`;
            console.log('New vcloudLink', vcloudLink);
            }
            
            const vcloudRes = await fetch(PROXY_URL + vcloudLink, {
                headers,
                signal,
                redirect: 'follow',
            });
            const vcloudData = await vcloudRes.text();
            const $ = cheerio.load(vcloudData);

            const linkClass = $('.btn-success.btn-lg.h6,.btn-danger,.btn-secondary');
            for (const element of linkClass) {
            const itm = $(element);
            let link = itm.attr('href') || '';

            switch (true) {
                case link?.includes('.dev') && !link?.includes('/?id='):
                streamLinks.push({server: 'Cf Worker', link: link, type: 'mkv'});
                break;

                case link?.includes('pixeld'):
                if (!link?.includes('api')) {
                    const token = link.split('/').pop();
                    const baseUrl = link.split('/').slice(0, -2).join('/');
                    link = `${baseUrl}/api/file/${token}?download`;
                }
                streamLinks.push({server: 'Pixeldrain', link: link, type: 'mkv'});
                break;

                case link?.includes('hubcloud') || link?.includes('/?id='):
                try {
                    const newLinkRes = await fetch(PROXY_URL + link, {
                        method: 'HEAD',
                        headers,
                        signal,
                        redirect: 'manual',
                    });

                    let newLink = link;
                    if (newLinkRes.status >= 300 && newLinkRes.status < 400) {
                    newLink = newLinkRes.headers.get('location') || link;
                    } else if (newLinkRes.url && newLinkRes.url !== link) {
                    newLink = newLinkRes.url;
                    } else {
                    newLink = newLinkRes.headers.get('location') || link;
                    }
                    if (newLink.includes('googleusercontent')) {
                    newLink = newLink.split('?link=')[1];
                    } else {
                    const newLinkRes2 = await fetch(PROXY_URL + newLink, {
                        method: 'HEAD',
                        headers,
                        signal,
                        redirect: 'manual',
                    });

                    if (newLinkRes2.status >= 300 && newLinkRes2.status < 400) {
                        newLink =
                        newLinkRes2.headers.get('location')?.split('?link=')[1] ||
                        newLink;
                    } else if (newLinkRes2.url && newLinkRes2.url !== newLink) {
                        newLink = newLinkRes2.url.split('?link=')[1] || newLinkRes2.url;
                    } else {
                        newLink =
                        newLinkRes2.headers.get('location')?.split('?link=')[1] ||
                        newLink;
                    }
                    }

                    streamLinks.push({
                    server: 'hubcloud',
                    link: newLink,
                    type: 'mkv',
                    });
                } catch (error) {
                    console.log('hubcloudExtracter error in hubcloud link: ', error);
                }
                break;

                case link?.includes('cloudflarestorage'):
                streamLinks.push({server: 'CfStorage', link: link, type: 'mkv'});
                break;

                case link?.includes('fastdl') || link?.includes('fsl.'):
                streamLinks.push({server: 'FastDl', link: link, type: 'mkv'});
                break;

                case link.includes('hubcdn') && !link.includes('/?id='):
                streamLinks.push({
                    server: 'HubCdn',
                    link: link,
                    type: 'mkv',
                });
                break;

                default:
                if (link?.includes('.mkv')) {
                    const serverName =
                    link
                        .match(/^(?:https?:\/\/)?(?:www\.)?([^\/]+)/i)?.[1]
                        ?.replace(/\./g, ' ') || 'Unknown';
                    streamLinks.push({server: serverName, link: link, type: 'mkv'});
                }
                break;
            }
            }

            console.log('streamLinks', streamLinks);
            return streamLinks;
        } catch (error) {
            console.log('hubcloudExtracter error: ', error);
            return [];
        }
    }


    // =====================================================================================
    // Contenu de : vega-app/src/lib/providers/gdflixExtractor.ts
    // =====================================================================================
    async function gdFlixExtracter(link, signal) {
        try {
            const streamLinks = [];
            const res = await proxiedAxios.get(link, {headers, signal});
            console.log('gdFlixExtracter', link);
            const data = res.data;
            let $drive = cheerio.load(data);
            
            if ($drive('body').attr('onload')?.includes('location.replace')) {
            const newLink = $drive('body')
                .attr('onload')
                ?.split("location.replace('")?.[1]
                .split("')")?.[0];

            console.log('newLink', newLink);
            if (newLink) {
                const newRes = await proxiedAxios.get(newLink, {headers, signal});
                $drive = cheerio.load(newRes.data);
            }
            }

            try {
            const r2Link =
                $drive('..btn.btn-outline-success').attr('href') ||
                $drive('a:contains("CLOUD DOWNLOAD")').attr('href') ||
                '';
            console.log('r2Link', r2Link);
            if (r2Link) {
                streamLinks.push({
                server: 'R2',
                link: r2Link,
                type: 'mkv',
                });
            }
            } catch (err) {
            console.log('R2 link not found', err);
            }

            try {
            const pixelDrainLink = $drive('.btn.btn-success').attr('href') || '';
            console.log('pixelDrainLink', pixelDrainLink);
            if (pixelDrainLink) {
                streamLinks.push({
                server: 'PixelDrain',
                link: pixelDrainLink,
                type: 'mkv',
                });
            }
            } catch (err) {
            console.log('PixelDrain link not found', err);
            }
            
            try {
            const baseUrl = link.split('/').slice(0, 3).join('/');
            const resumeDrive = $drive('.btn-secondary').attr('href') || '';
            console.log('resumeDrive', resumeDrive);
            const hostname = resumeDrive.split('/')[2] || '';
            console.log('hostname', hostname);
            if (resumeDrive.includes('indexbot') || hostname.includes('bot')) {
                const resumeBotRes = await proxiedAxios.get(resumeDrive, {headers});
                console.log('resumeBotRes', resumeBotRes.data);
                const resumeBotToken = resumeBotRes.data.match(
                /formData\.append\('token', '([a-f0-9]+)'\)/,
                )[1];
                console.log('resumeBotToken', resumeBotToken);
                const resumeBotBody = new FormData();
                resumeBotBody.append('token', resumeBotToken);
                const resumeBotPath = resumeBotRes.data.match(
                /fetch('\/download\?id=([a-zA-Z0-9\/+]*)'/, 
                )[1];
                const resumeBotBaseUrl = resumeDrive.split('/download')[0];

                const resumeBotDownload = await fetch(
                PROXY_URL + resumeBotBaseUrl + '/download?id=' + resumeBotPath,
                {
                    method: 'POST',
                    body: resumeBotBody,
                    headers: {
                    'Referer': resumeDrive,
                    'Cookie': 'PHPSESSID=7e9658ce7c805dab5bbcea9046f7f308',
                    },
                },
                );
                const resumeBotDownloadData = await resumeBotDownload.json();
                console.log('resumeBotDownloadData', resumeBotDownloadData.url);
                streamLinks.push({
                server: 'ResumeBot',
                link: resumeBotDownloadData.url,
                type: 'mkv',
                });
            } else {
                const url = baseUrl + resumeDrive;
                const resumeDriveRes = await proxiedAxios.get(url, {headers});
                const resumeDriveHtml = resumeDriveRes.data;
                const $resumeDrive = cheerio.load(resumeDriveHtml);
                const resumeLink = $resumeDrive('.btn-success').attr('href');
                if (resumeLink) {
                streamLinks.push({
                    server: 'ResumeCloud',
                    link: resumeLink,
                    type: 'mkv',
                });
                }
            }
            } catch (err) {
            console.log('Resume link not found', err);
            }
            return streamLinks;
        } catch (error) {
            console.log('gdflix error: ', error);
            return [];
        }
    }

    const streamExtractors = {
        hubcloudExtracter,
        gdFlixExtracter,
        gofileExtracter,
        superVideoExtractor
    };

    window.streamExtractors = streamExtractors;

})(window);

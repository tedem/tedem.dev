import { LEGAL_TITLES } from '@/i18n/legal/titles';
import type { LegalDocuments } from '@/i18n/legal/types';

/*
 * English legal documents. Keep them in step with tr.ts, and update `updated` whenever
 * the meaning changes. They describe what the site actually does: Change them together
 * with the code (new cookies, analytics, a mail service, another host).
 */

const en = {
  privacy: {
    title: LEGAL_TITLES.en.privacy,
    description: 'What personal data tedem.dev handles, why, for how long, and your rights over it.',
    updated: '2027-01-02',
    summary: [
      "No advertising and no trackers. Visits are counted with Cloudflare Web Analytics, which uses no cookies and doesn't identify you; posts keep only a total read count, the same way.",
      'The server keeps short-lived logs (IP address, page, browser) for security; they are deleted after 14 days.',
      'Only the cookies the site needs. A theme you choose yourself is remembered on your device for about six months; until you choose one, nothing is stored for it.',
      "If you write to me by email, through the contact form, or on WhatsApp, your message is used only to reply to you; form messages aren't kept on the site.",
      'On the question page, your name and email are optional; your email is needed only if you ask for the question not to be published. Your email address is used only to send you the answer and is deleted from the site once that is sent.',
      "If you leave your email address in the workshop, it's used only to ask you to confirm it and to tell you once that the project you picked is out, and is deleted from the site once that news is sent.",
    ],
    sections: [
      {
        id: 'controller',
        title: 'Who is responsible',
        blocks: [
          'tedem.dev is a personal website run by {owner}, based in Istanbul, Turkey. {owner} is the data controller for the personal data described here, under the Turkish Personal Data Protection Law No. 6698 (KVKK) and, where it applies, the EU General Data Protection Regulation (GDPR).',
          'For anything about this policy or your data, write to {email}.',
        ],
      },
      {
        id: 'data',
        title: 'What data is handled, and why',
        blocks: [
          {
            table: {
              head: ['Data', 'Purpose', 'Legal basis', 'Kept for'],
              rows: [
                [
                  'Server logs: IP address, date and time, requested page, browser (user agent), referring page',
                  'Keeping the site secure and running, finding errors and abuse',
                  'Legitimate interest (KVKK art. 5/2-f, GDPR art. 6(1)(f))',
                  '14 days',
                ],
                [
                  "Sessions: for each visit, a random session number, your IP address, your browser (user agent), and the time of your last request; if you're signed in, also your account",
                  'Keeping a visit together: forms, messages after sending one, and your sign-in',
                  'Legitimate interest; strictly necessary for the site',
                  'Two hours after your last request; then deleted within a day',
                ],
                [
                  'Necessary cookies',
                  'Sessions, protecting forms against forged requests',
                  'Legitimate interest; strictly necessary for the site',
                  'See "Cookies" below',
                ],
                [
                  "Preference (a cookie and your browser's local storage): the theme, only if you choose one",
                  'Remembering your choice between visits',
                  'Your own choice, made with a control that says it is kept; legitimate interest (KVKK art. 5/2-f, GDPR art. 6(1)(f))',
                  'About six months from your choice, or until you delete it',
                ],
                [
                  "Emails and contact form messages you send: your name, email address, the topic you pick, your message, and the page's language; from a welcome page (such as tedem.dev/x), also the platform you came from. Form messages aren't kept on the site; they are forwarded to me as an email.",
                  'Reading and replying to your message',
                  'Legitimate interest; steps you asked for (KVKK art. 5/2-c, GDPR art. 6(1)(b))',
                  'Until the conversation is over, at most two years',
                ],
                [
                  'Comments: your name, email address, and comment',
                  'Publishing the comment under your name after review; the email address is never shown and is used only to answer you in private or to deal with abuse.',
                  'Your request to publish it (KVKK art. 5/2-c, GDPR art. 6(1)(b)); legitimate interest for moderation',
                  'While the post is online, or until you ask for removal',
                ],
                [
                  "Questions from the question page: your question, the note color you pick, the page's language, whether it may be published, and, if you give them, your name and email address",
                  'Reading and answering your question, sending you the answer by email once if you want that, and, unless you asked for it to stay private, publishing the question, your name if given, and the answer on the site; the email address is never shown.',
                  'Your request for an answer (KVKK art. 5/2-c, GDPR art. 6(1)(b)); legitimate interest for moderation',
                  'The email address until the answer is sent or the question is deleted; the rest until the question is deleted or you ask for removal',
                ],
                [
                  "Workshop list: your email address, the project you pick, and the page's language",
                  "Sending you a link to confirm your address and, once you did, telling you by email, once, that the project is out. Until you confirm, your address isn't put on the list; a one-way hash of it is kept to limit how many confirmation emails it can get.",
                  'Your request to be told (KVKK art. 5/2-c, GDPR art. 6(1)(b))',
                  'Until that email is sent or you ask for removal; the hash is valid for one day and is deleted within a day after that',
                ],
                [
                  "Limits: when you use a form or the WhatsApp button, sign in, or read a post, your IP address and how many times you did it; not linked to your message or to the post. With IPv6, it's the network part of the address. When a link to reset a password is asked for, a one-way hash of the email address typed is counted too.",
                  'Stopping spam and too many messages in a short time',
                  'Legitimate interest (KVKK art. 5/2-f, GDPR art. 6(1)(f))',
                  'The count is valid for one day at most and is deleted within a day after that.',
                ],
                [
                  "Read counts: your IP address and browser, together with the post, hashed one way with a random key that is made for the day and deleted the next; the IP address itself isn't stored with it. The network part of the address, together with the post, is hashed in the same way and counted.",
                  'When you really read a post (staying on it for a while and scrolling into it), adding one to its total read count, counting the same person once a day, and limiting how many reads of a post one network can add in a day',
                  'Legitimate interest (KVKK art. 5/2-f, GDPR art. 6(1)(f))',
                  "The hash for two days; the count for a network is valid for one day and is deleted within a day after that; the post's total read count stays, but can't be tied to anyone.",
                ],
                [
                  "Visit statistics: the page you open (without its query string), the page you came from, your browser, operating system, and device type, your country, and how fast the page loaded. No cookie or identifier is used, so visits can't be tied to you.",
                  'Seeing how many people visit, which pages they read, and how fast the site is',
                  'Legitimate interest (KVKK art. 5/2-f, GDPR art. 6(1)(f))',
                  'Cloudflare keeps full records for seven days, then a sample of about 10%; statistics go back at most six months.',
                ],
                [
                  'Account data, only if you have an account: name, email, password (stored hashed), and two-factor and passkey data; if you ask to reset your password, also a record of that',
                  'Signing in to the admin area',
                  'Performance of a contract (KVKK art. 5/2-c, GDPR art. 6(1)(b))',
                  'Until the account is deleted; the record of a reset is valid for one hour and is deleted within a day after that',
                ],
              ],
            },
          },
          'The data is collected electronically: Part of it you give yourself, in the forms or by email; the rest comes about automatically when you use the site, through server logs, cookies, and the counts above.',
          'Backups of the server are kept for at most 14 days. What is deleted from the site can stay in them until then; they are used only to bring the site back after a failure.',
          "Personal data isn't used for automated decisions or profiling.",
          "Once approved, a comment and the name you gave are public on the post's page; until then only I see it, and I delete the ones I don't approve.",
          'Once answered, a question, the name you gave, if any, and the answer are public on the question page. If you tick "Don\'t publish it, answer only me", none of them is published.',
        ],
      },
      {
        id: 'not-collected',
        title: "What isn't collected",
        blocks: [
          {
            list: [
              'No visitor profiles and no advertising. The only statistics are the visit statistics and the total read count described above, and no cookie is used for either.',
              'No social media widgets or embedded content that reports back to other companies',
              "Fonts and all other files are served from the site's own address (tedem.dev). The one exception is Cloudflare's Web Analytics script, described below; your browser makes no requests to any other outside font, script, or content service.",
              'Your data is never sold or rented to anyone.',
            ],
          },
          "Links to other sites (GitHub, LinkedIn, and others) are plain links. Once you follow one, that site's own privacy policy applies.",
        ],
      },
      {
        id: 'cookies',
        title: 'Cookies',
        blocks: [
          'A cookie is a small file your browser keeps for a site. tedem.dev uses these:',
          {
            table: {
              head: ['Name', 'Type', 'Purpose', 'Lifetime'],
              rows: [
                [
                  'tedem-session',
                  'Necessary',
                  'Keeps your session (and your sign-in, if you have an account)',
                  'Two hours of inactivity',
                ],
                [
                  'XSRF-TOKEN',
                  'Necessary',
                  'Protects forms against cross-site request forgery',
                  'Two hours of inactivity',
                ],
                [
                  'appearance',
                  'Preference',
                  'Remembers the theme you chose (light or dark)',
                  'About six months from your choice',
                ],
                [
                  'remember_web_...',
                  'Necessary',
                  'Only with an account, and only if you tick "Remember me": keeps you signed in',
                  'About 13 months, or until you sign out',
                ],
                [
                  'sidebar_state',
                  'Necessary',
                  'Only in the admin area: keeps the side menu open or closed, as you left it',
                  'Seven days',
                ],
              ],
            },
          },
          "Necessary cookies can't be turned off, as the site doesn't work without them. The preference cookie is set only when you choose the light or dark theme yourself, and holds only that word; the server uses it to send the page in the right theme. Choosing \"System\" at the bottom of any page deletes it, together with its copy in your browser's local storage.",
          "Your choice is also written to your browser's local storage (localStorage), with the time it runs out, and is never sent from there to the server. Nothing is written until you choose, and a visit doesn't extend the time; once it has passed, your next visit deletes the choice. Should your browser delete the theme cookie sooner, it's set again from the copy here, for the time that is left:",
          {
            table: {
              head: ['Name', 'Type', 'Purpose', 'Lifetime'],
              rows: [
                [
                  'appearance',
                  'Preference',
                  'Remembers the theme you chose',
                  'About six months, or until you choose "System"',
                ],
              ],
            },
          },
          "You can also delete all of this at any time in your browser's settings, by clearing the data of tedem.dev. Which statuses you've opened is stored nowhere: The page remembers it only until it's closed or loaded again.",
        ],
      },
      {
        id: 'sharing',
        title: 'Who else handles the data',
        blocks: [
          {
            list: [
              'Hosting: The site runs on a virtual server at Google Cloud Platform, which processes the data above only to run that server.',
              "Network and security: Every request to the site passes through Cloudflare's network before it reaches the server. Cloudflare processes your IP address and request details to serve the site quickly from a location near you, cache its files, and block attacks. If a page fails to load, your browser may report the error to Cloudflare (Network Error Logging). It also counts visits with Cloudflare Web Analytics: Cloudflare adds a small script, loaded from static.cloudflareinsights.com, to every page, and your browser sends the visit statistics described above to tedem.dev, where Cloudflare receives them. Cloudflare adds no cookies and processes the data only to provide these services.",
              'Email: Messages you send are stored by my email provider. Messages from the contact form reach me as an email sent through Resend, and an answer to your question, the link that confirms your address, the news that a project is out, or, if you have an account, an email about it, such as a link to reset your password, is sent to you the same way; Resend processes them only to deliver them and keeps a copy of each for 30 days, also of the address it went to.',
              'WhatsApp: If you press the WhatsApp button, you move to WhatsApp (Meta), whose own privacy policy covers what you write there. Your phone number and messages are used only to reply to you.',
              'Authorities: only when the law requires it',
            ],
          },
          'These providers may store data outside Turkey. Such transfers rely on the safeguards required by KVKK article 9 and, where it applies, Chapter V of the GDPR, such as standard contractual clauses.',
        ],
      },
      {
        id: 'security',
        title: 'Security',
        blocks: [
          'The site is served only over HTTPS. Passwords are stored hashed, sessions are encrypted, sign-in is rate limited, and accounts can use two-factor authentication and passkeys. No system is perfectly secure; if you find a problem, please report it to {email}.',
        ],
      },
      {
        id: 'rights',
        title: 'Your rights',
        blocks: [
          'Under KVKK article 11 and, where it applies, the GDPR, you can:',
          {
            list: [
              'learn whether your personal data is processed, and request information about it',
              'learn the purpose of the processing and whether the data is used accordingly',
              'know the third parties, in Turkey or abroad, to whom it is transferred',
              'have incomplete or inaccurate data corrected, and have data deleted or destroyed',
              'ask for those corrections and deletions to be passed on to the third parties who received the data',
              'object to a result against you that arises only from automated analysis',
              'claim compensation for damage caused by unlawful processing',
              'under the GDPR, also restrict processing, object to it, receive your data in a portable format, and withdraw consent at any time',
            ],
          },
          'Send requests to {email}. They are answered free of charge and within 30 days at the latest. You may also complain to the Turkish Personal Data Protection Authority (KVKK) or, in the EU, to your local data protection authority.',
        ],
      },
      {
        id: 'children',
        title: 'Children',
        blocks: [
          "The site isn't aimed at children. If you believe a child has sent personal data, write to {email}, and it will be deleted.",
        ],
      },
      {
        id: 'changes',
        title: 'Changes to this policy',
        blocks: [
          'This policy changes when the site does. The date at the top shows the latest version; significant changes are also noted here:',
          {
            list: [
              "January 1, 2027: The site no longer asks for consent to cookies. It remembers only a theme you choose yourself, for about six months, and no longer stores the terminal's look or which statuses you've seen. What it kept for these before, such as your answer to the cookie question, is deleted on your next visit.",
              'December 26, 2026: An address left in the workshop goes on the list only once you confirm it. The policy now also names session records, backups, the copies Resend keeps, and two cookies of the admin area; your theme is kept for about six months instead of one year.',
            ],
          },
        ],
      },
    ],
  },

  terms: {
    title: LEGAL_TITLES.en.terms,
    description: 'The rules for using tedem.dev: content ownership, acceptable use, accounts, and liability.',
    updated: '2027-01-01',
    summary: [
      'The site is free to read; please use it fairly.',
      'Posts and design are mine; quote them with a link back.',
      'Code snippets in posts are free to use in your own projects.',
      'Everything is shared as is, as personal opinion, and without warranty.',
    ],
    sections: [
      {
        id: 'about',
        title: 'About these terms',
        blocks: [
          'These terms apply to tedem.dev and all of its pages ("the site"), run by {owner}. By using the site, you agree to them; if you don\'t, please don\'t use it.',
          'The {privacy} explains how personal data is handled and is part of these terms.',
        ],
      },
      {
        id: 'content',
        title: 'Content and ownership',
        blocks: [
          'Unless stated otherwise, the posts, text, design, and images on the site belong to {owner} and are protected by copyright, including the Turkish Law No. 5846 on Intellectual and Artistic Works.',
          {
            list: [
              'You may quote short excerpts, with credit and a link to the original page.',
              'Republishing whole posts, translating them, or using them commercially needs written permission.',
              'Code snippets in posts may be used in your own projects, free of charge and without warranty, unless the post says otherwise.',
              'Names and logos of other products belong to their owners and appear only to refer to them.',
            ],
          },
        ],
      },
      {
        id: 'acceptable-use',
        title: 'Acceptable use',
        blocks: [
          "When using the site, don't:",
          {
            list: [
              'try to break into it, disrupt it, or test its security without permission (security reports are welcome at {email})',
              'send automated requests that burden the server, or get around its rate limits',
              'use the content to mislead people or to pretend to be {owner}',
            ],
          },
          'Access may be blocked for anyone who breaks these rules.',
        ],
      },
      {
        id: 'accounts',
        title: 'Accounts',
        blocks: [
          "The admin area exists to run the site, and there is no sign-up. If you have an account, you are responsible for keeping your sign-in details safe. Accounts that break these terms, or that aren't used, may be suspended or deleted without notice.",
        ],
      },
      {
        id: 'comments',
        title: 'Comments',
        blocks: [
          'Comments are reviewed before they appear, and may be declined or removed at any time without a reason. When you comment:',
          {
            list: [
              'Be respectful, and stay on the topic of the post.',
              "Don't post advertising, spam, illegal content, or other people's personal data.",
              "Don't pretend to be someone else.",
            ],
          },
          'You keep the rights to what you write and are responsible for it. By sending a comment, you allow it to be shown, with the name you gave, on the site. To have one of your comments removed, write to {email}.',
        ],
      },
      {
        id: 'questions',
        title: 'Questions',
        blocks: [
          'The rules for comments apply on the question page too. Questions may go unanswered or be deleted without a reason; before one is published, typos may be corrected and personal details taken out.',
          'By sending a question, you allow it to be shown on the site with its answer, and with your name if you gave one, unless you asked for it to stay private. To have it removed, write to {email}.',
        ],
      },
      {
        id: 'links',
        title: 'Links to other sites',
        blocks: [
          "The site links to other sites for convenience. {owner} doesn't control them and isn't responsible for their content or practices.",
        ],
      },
      {
        id: 'warranty',
        title: 'No warranty',
        blocks: [
          'Content is personal opinion and experience, may go out of date, and isn\'t professional advice. The site is provided "as is" and "as available," without any warranty that it is accurate, complete, or always available.',
        ],
      },
      {
        id: 'liability',
        title: 'Limitation of liability',
        blocks: [
          "To the extent the law allows, {owner} isn't liable for damage arising from the use of the site or its content, or from being unable to use it. Nothing in these terms limits liability that the law doesn't allow to be limited, such as liability for intent or gross negligence.",
        ],
      },
      {
        id: 'changes',
        title: 'Changes to these terms',
        blocks: [
          'These terms may be updated; the date at the top shows the latest version. Using the site after a change means you accept the new version.',
        ],
      },
      {
        id: 'law',
        title: 'Governing law',
        blocks: [
          'These terms are governed by the laws of the Republic of Turkey. Istanbul courts and enforcement offices have jurisdiction over disputes, without affecting any mandatory rights you have as a consumer.',
        ],
      },
      {
        id: 'contact',
        title: 'Contact',
        blocks: ['Questions about these terms: {email}.'],
      },
    ],
  },
} satisfies LegalDocuments;

export default en;

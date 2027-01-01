/** The policy texts. docs/features/policies.md explains the legal limits behind the wording. */

/** A string is a paragraph, and a list is bullet points. */
export type PolicySection = { heading: string; body: (string | string[])[] }
export type Policy = { slug: string; title: string; summary: string; sections: PolicySection[] }

/** Change this whenever a text changes. */
export const POLICIES_DATE = '1 January 2027'

export const POLICIES: Policy[] = [
  {
    slug: 'terms',
    title: 'Terms of use',
    summary: 'The rules for using Shark IELTS, and the limits of what we are responsible for.',
    sections: [
      {
        heading: '1. Agreeing to these terms',
        body: [
          'These terms are an agreement between you and the operator of Shark IELTS ("we", "us"). You accept them when you create an account. If you do not agree, please do not create one.',
          'If you are under 18, a parent or guardian must read these terms and agree to them for you.',
        ],
      },
      {
        heading: '2. What we offer',
        body: [
          'Shark IELTS is an independent, self-study practice tool for Academic Reading and Listening. It is not an official test, a school, or an immigration, admissions or careers adviser.',
          'The service is free at the moment. We may add, change or remove features and tests, or close the service. Where we reasonably can, we will tell you first.',
        ],
      },
      {
        heading: '3. Your account',
        body: [
          [
            'Give correct details and keep them up to date.',
            'Keep your password secret, and do not share your account.',
            'Tell us quickly if you think someone else has used your account.',
          ],
          'You are responsible for what happens through your account, unless it happened because of our fault.',
        ],
      },
      {
        heading: '4. What you must not do',
        body: [
          [
            'Copy, sell, publish or share our tests, recordings, answers or explanations.',
            'Collect content automatically, or use it to build a competing service.',
            'Break into, overload or disturb the service, or get around its limits.',
            'Use the service for anything illegal, or to harm someone else.',
          ],
          'If we have good reason to believe you broke these rules, we may limit, suspend or close your account. We will tell you why unless the law stops us, and you can ask us to look again.',
          'If you break these terms and that causes a loss to us or to someone else, you are responsible for that loss as the law provides.',
        ],
      },
      {
        heading: '5. No promise about results',
        body: [
          'The service is provided "as is" and "as available". As far as the law allows, we make no promise that it will be free of errors, always online, or right for your purpose.',
          'Scores and bands are estimates made by software. They do not predict or guarantee your result in a real test. The Disclaimer explains this further and is part of these terms.',
        ],
      },
      {
        heading: '6. Limits on our responsibility',
        body: [
          'As far as the law allows, we are not responsible for:',
          [
            'your result in any real test, or a decision by a university, employer, visa office or anyone else;',
            'test fees, course fees, travel, visa costs, or lost opportunities or income;',
            'decisions you make based on a practice score, explanation or other content;',
            'lost answers, highlights, notes or history, or time when the service is not working;',
            'problems with your device, browser or internet connection;',
            'websites, recordings or services run by others;',
            'events beyond our reasonable control, such as power or network failures, attacks or natural disasters;',
            'losses that neither of us could reasonably have expected when you accepted these terms.',
          ],
          'If we are still found responsible for a loss, then as far as the law allows, we only owe compensation for the direct and proven part that we caused. You must also take reasonable steps to keep your loss small.',
          'Nothing in these terms removes or limits a responsibility that the law does not let us remove or limit, or any right you have as a consumer.',
        ],
      },
      {
        heading: '7. Changes to these terms',
        body: [
          'We may update these terms. We will publish the new version here, with its date, before it applies. It will not apply to anything that happened earlier. If you do not agree with a change, you can stop using the service and ask us to close your account at no cost.',
        ],
      },
      {
        heading: '8. Law and disputes',
        body: [
          'Vietnamese law applies to these terms. Please contact us first, so we can try to solve the problem together. You keep your right to complain to the authorities or go to a court that has the power to decide the case.',
          'If part of these terms is not valid, the rest still applies.',
        ],
      },
    ],
  },
  {
    slug: 'disclaimer',
    title: 'Disclaimer',
    summary: 'What a practice score means, and our position on the IELTS name.',
    sections: [
      {
        heading: 'Not connected to IELTS',
        body: [
          'Shark IELTS is independent. It is not owned, approved, sponsored or endorsed by the British Council, IDP IELTS, or Cambridge University Press & Assessment.',
          'IELTS is a registered trade mark of its owners. We use the word only to say which test our practice material helps you prepare for.',
        ],
      },
      {
        heading: 'Practice scores are estimates',
        body: [
          [
            'Our tests are not official tests, and may be easier or harder than a real one.',
            'Band scores come from a general conversion table. The real boundaries change from test to test.',
            'A score here is not a certificate, and no school, employer or visa office should rely on it.',
            'Practising here does not guarantee any result.',
          ],
        ],
      },
      {
        heading: 'Information, not advice',
        body: [
          'Everything here is general study material. It is not admissions, immigration, legal or career advice. Check test rules, dates and fees with the official test centre, and entry requirements with the place you are applying to.',
        ],
      },
      {
        heading: 'Mistakes',
        body: [
          'We try to be accurate, but answers and explanations may contain mistakes. If you find one, please tell us and we will look at it.',
          'This page does not remove any right that the law gives you.',
        ],
      },
    ],
  },
  {
    slug: 'privacy',
    title: 'Privacy policy',
    summary: 'What we know about you, why, and what you can ask us to do.',
    sections: [
      {
        heading: 'What we keep',
        body: [
          [
            'Account: your email, username and password. The password is stored only in a scrambled form that we cannot read.',
            'Profile, if you fill it in: full name, phone number, picture link and target band.',
            'Practice: the tests you start, your answers, scores and times.',
            'Vocabulary: the words you save, your notes, the sentences where you found them, and your review history.',
            'Security: your internet (IP) address is counted for up to one hour when you log in or register, to stop attacks. Our hosting services may also keep technical logs.',
          ],
          'Please do not put sensitive information, such as health or identity document details, in your answers or profile.',
        ],
      },
      {
        heading: 'Why we use it',
        body: [
          [
            'To run your account, save and mark your answers, and show your history.',
            'To keep the service safe and fix problems.',
            'To do what the law requires.',
          ],
          'We need the account and practice data to give you the service. The profile is optional, and you can empty it at any time. We do not sell your data or use it for advertising. We will ask you separately before using it for anything new that needs your consent.',
        ],
      },
      {
        heading: 'Who can see it',
        body: [
          'Our administrators, the companies that host the service for us, and authorities when the law requires it. Recordings and pictures may come from other websites, which can then see your IP address.',
        ],
      },
      {
        heading: 'How long we keep it',
        body: [
          'We keep your data while you have an account. When you ask us to delete the account, we delete the data unless the law requires or allows us to keep some of it.',
        ],
      },
      {
        heading: 'Your rights',
        body: [
          'You can ask us to:',
          [
            'tell you how your data is used, and give you a copy;',
            'correct or delete it;',
            'stop or limit its use, or withdraw a consent you gave.',
          ],
          'You can also object, complain to the authorities, go to court and claim compensation as the law provides. We may need to check who you are first. We will answer within the time limits set by law. If you ask us to delete or stop using data the service needs, we may have to close your account.',
        ],
      },
      {
        heading: 'Children',
        body: [
          'If you are under 18, please ask a parent or guardian before you register. A parent or guardian can contact us to use these rights for a child, or to have the account deleted.',
        ],
      },
      {
        heading: 'Keeping it safe',
        body: [
          'We take reasonable steps to protect your data, but no online service is completely secure. If something goes wrong with your data, we will tell the authorities, and you, when the law requires it.',
        ],
      },
    ],
  },
  {
    slug: 'cookies',
    title: 'Cookies and browser storage',
    summary: 'The small files that keep you logged in. We use none for advertising or tracking.',
    sections: [
      {
        heading: 'Cookies',
        body: [
          [
            'SESSION keeps you logged in. It stops working when you log out, or after 7 days without a visit.',
            'XSRF-TOKEN protects you from other websites sending requests in your name.',
          ],
          'The service cannot work without these two, so there is nothing to switch on or off.',
        ],
      },
      {
        heading: 'Kept in your browser',
        body: [
          [
            'Answers that have not reached our server yet.',
            'Your flags, highlights and notes.',
            'Your volume, playing speed, text size, colours and screen layout, and your place in an exam recording.',
          ],
          'This stays on your device, and only unsent answers are sent to us. On a shared computer, clear the site data in your browser when you finish. Clearing it removes flags, highlights, notes and any unsent answers.',
        ],
      },
      {
        heading: 'Other websites',
        body: ['A website that hosts one of our recordings or pictures may set its own cookies. We do not control those.'],
      },
    ],
  },
  {
    slug: 'copyright',
    title: 'Copyright and reports',
    summary: 'Who owns the content here, and how to report a problem with it.',
    sections: [
      {
        heading: 'Our content',
        body: [
          'The tests, explanations, design and code belong to us or to the people who let us use them. You may use them for your own study. Any other copying, sharing or selling needs our written permission, unless the law allows it.',
        ],
      },
      {
        heading: 'Report a copyright problem',
        body: [
          'We respect the work of others. If you believe something here uses your work without permission, send us:',
          [
            'your name and contact details;',
            'what the work is, and something that shows you own it or act for the owner;',
            'the address of the page where you saw it;',
            'a statement that your report is true.',
          ],
          'We will look at every complete report, and remove or block the content if the report is well founded. Removing something is not an admission that we did anything wrong. False reports may make you responsible for the damage they cause.',
        ],
      },
    ],
  },
]

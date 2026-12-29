# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
React + Vite + TypeScript, installable as a PWA. The data lives on the device (IndexedDB) behind a single data layer (`src/dados`), so an online database can be plugged in later. No login and no online backend for now. The user chose this after trying Supabase and then Firebase.

## Users
One person (the owner), a beginner in programming, who organizes their personal life. They use it mostly on an iPhone, as an app added to the Home Screen, and also on the computer. They open the Hoje screen three times a day:
- in the morning, to plan the day (choose up to 3 goals and look at the routine);
- quickly throughout the day, to mark what they did;
- at night, to review progress and write what was good about the day.

## Product Purpose
A personal organization app in Portuguese. The day is centered on up to 3 goals, a timed routine that changes with the day of the week, quick capture of ideas and tasks, and one line of daily gratitude. Monthly and yearly goals show their progress.

Success means the owner opens it every day and feels the day is under control.

## Operating Context
- Morning planning, one-thumb marking while on the move, and a night review.
- Mobile-first: bottom menu on the phone and side menu on the computer.
- Large touch targets, so each item is marked with one tap.
- A small celebration animation when a goal is completed.

## Capabilities and Constraints
- Part 1 covers Hoje, Metas, Rotina (per day of the week, editable; Saturday starts empty) and Ajustes (theme, export and import of a JSON backup).
- Planned later: Dinheiro, Clientes, Inglês, Treinos, Dieta, Sunday review, intercâmbio countdown and notifications.
- Free only: nothing that requires a credit card.
- Dark theme by default, with a light option. Green is the accent color (the user asked for it).

## Brand Commitments
- Name: "Gestão".
- Language: Brazilian Portuguese.
- Required by the user: dark theme with a near-black background and dark gray cards, a light-theme option, a green accent, rounded cards, plenty of space and easy-to-read type.
- Craft bar: Apple's own apps (Fitness, Saúde, Lembretes).
- It must NOT feel childish, cluttered, cold and lifeless, or like a spreadsheet.

## Evidence on Hand
- No real data yet. All example content is synthetic.
- `prototipo/hoje.html` now holds the Hoje screen in the "Passaporte" direction the user chose on 2026-12-29. It replaced a first prototype that the user had rejected as too generic.

## Product Principles
- The day fits in one glance: 3 goals first, everything else in support.
- One tap to mark something; never a form when a tap will do.
- Warm and alive, but adult: celebration is small and earned.
- Calm density: show less and make it clear.

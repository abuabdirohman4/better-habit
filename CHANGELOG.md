# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.3] - 2026-12-01

### Improved
- **New app icon**: refreshed icon in the shared style of Abu's personal apps (deep color, metallic white symbol). Adds real PNG icons (192/512, maskable, 180 apple-touch) so iOS and Android show it properly; the manifest now separates `any` and `maskable`.

## [1.0.1] - 2025-09-15

### Added
- Version 1.0.1 release

## [1.0.2] - 2025-09-15

### Added
- Version 1.0.2 release

## [Unreleased]

### Fixed
- [Describe your bug fixes here]
- [Example: Fixed calendar not displaying habit completions correctly]
- [Example: Resolved PWA installation issues on iOS Safari]

### Added
- Versioning system implementation
- Automated release scripts
- GitHub Actions for CI/CD

## [1.0.0] - 2024-12-22

### Added
- Initial release of Better Habit
- User authentication with NextAuth.js
- Habit creation and management
- Progress tracking and analytics
- PWA features for mobile installation
- Google Sheets as database backend
- Responsive design with Tailwind CSS
- Bottom navigation for mobile experience
- Calendar view for habit tracking
- Weekly progress visualization
- Habit performance analytics
- Modal components for user interactions
- Toggle components for settings
- Input components with validation
- Session management utilities
- SWR integration for data fetching
- Global loading state management
- PWA installation and offline support

### Features
- Create, edit, and delete habits
- Track daily habit completion
- View habit statistics and progress
- Calendar-based habit tracking
- Weekly progress reports
- Offline support with PWA
- Mobile-first responsive design
- Dark/light theme support
- Habit categorization (Spiritual, Health, Mind, To Dont List)
- Time-based habit scheduling
- Reminder system integration

### Technical
- Next.js 14 with App Router
- TypeScript for type safety
- SWR for data fetching and caching
- Google Sheets API integration
- NextAuth.js for authentication
- Tailwind CSS + DaisyUI for styling
- FontAwesome + React Icons
- AOS for scroll animations
- PWA with next-pwa
- Responsive design patterns

 CampusPulse — Real-Time Campus Experience

**One Campus. Many Phones. One Live Experience.**

CampusPulse is a real-time interactive platform developed for the **HackBriven × Serverpod Hackathon – Track 1: Here, Together**.

It connects people in the same physical place through shared live activities. Users can join a room using a QR code or a unique room code, participate in live polls, and share instant reactions with everyone in the room.

 Project Status

Currently in development.

 Key Features

- **Create Rooms:** Hosts can create live campus activity rooms.
- **Join with QR Code:** Participants can quickly join using a QR code or room code.
- **Live Polls:** Users can vote in real time.
- **Reaction Wall:** Participants can share emojis and reactions instantly.
- **Real-Time Synchronization:** Changes are shared across connected devices.

Tech Stack

| Technology | Purpose |
|---|---|
| Flutter | Mobile application |
| Dart | Programming language |
| Riverpod | State management |
| Serverpod 4 | Backend and real-time communication |
| PostgreSQL | Database |
| Git & GitHub | Version control |

Project Architecture

The project follows the Serverpod three-package structure:

- `campus_pulse_server` — Backend logic, endpoints, and database.
- `campus_pulse_client` — Generated type-safe Serverpod client.
- `campus_pulse_flutter` — Flutter application and user interface.

 How It Works

1. A host creates a CampusPulse room.
2. Participants join using a QR code or room code.
3. The host starts a live poll.
4. Participants vote from their own devices.
5. Results update in real time.
6. Everyone can share reactions on the live reaction wall.

Objective

Our goal is to make physical gatherings more interactive by connecting people through real-time digital experiences.

CampusPulse is designed for:
- College classrooms
- Workshops and seminars
- College festivals
- Student events
- Group activities and meetups

Future Improvements

- Live quizzes and competitions
- Anonymous voting
- Real-time chat
- Event analytics
- Host and participant authentication
- Live notifications
- Temporary rooms that disappear after an event

Hackathon

**Event:** HackBriven × Serverpod  
**Track:** Here, Together

---

*Built with Flutter, Dart, Riverpod, Serverpod, and PostgreSQL.*

**CampusPulse — Bringing people together, one interaction at a time.**

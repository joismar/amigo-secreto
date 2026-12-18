import { sql } from "@vercel/postgres";
import { Event } from "@/helpers/types";
import { LoginCandidate, pickParticipantsForLogin } from "@/helpers/login";

interface IRequest {
    method: string;
    body: {
        email: string;
        pass: string;
    };
}

interface IResponse {
    status: (code: number) => IResponse;
    end: () => void;
    json: (data: { success: boolean, events?: { event: Event, participantId: string, isAdmin: boolean }[], message?: string }) => void;
}

export default async function handler(req: IRequest, res: IResponse) {
    if (req.method === 'POST') {
        const { email, pass } = req.body;

        if (!email || !pass) {
            res.status(400).json({ success: false, message: 'Missing email or password' });
            return;
        }

        try {
            // Every registration with this email, in any event (any year).
            const { rows } = await sql<LoginCandidate>`
                SELECT id, event_id, pass, admin FROM participants
                WHERE lower(trim(email)) = lower(trim(${email}))
            `;

            const participants = pickParticipantsForLogin(rows, pass);

            if (!participants) {
                res.status(401).json({ success: false, message: 'Invalid credentials' });
                return;
            }

            const eventsData = await Promise.all(participants.map(async (p) => {
                const { rows: eventRows } = await sql<Event>`SELECT * FROM events WHERE id = ${p.event_id}`;
                if (eventRows.length > 0) {
                    return {
                        event: eventRows[0],
                        participantId: p.id,
                        isAdmin: p.admin
                    };
                }
                return null;
            }));

            const validEvents = eventsData.filter(e => e !== null) as { event: Event, participantId: string, isAdmin: boolean }[];

            res.status(200).json({ success: true, events: validEvents });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, message: (error as Error).message });
        }
    } else {
        res.status(405).end();
    }
}

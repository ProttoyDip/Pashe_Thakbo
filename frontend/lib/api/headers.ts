/** On every /api call, so an ngrok tunnel never answers with its browser-warning page instead of JSON. */
export const API_HEADERS = { "ngrok-skip-browser-warning": "1" };

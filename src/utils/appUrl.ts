const PUBLIC_APP_URL = (import.meta.env.VITE_PUBLIC_APP_URL ?? '').replace(/\/+$/, '');

export function isPublicAppUrlConfigured(): boolean {
    return PUBLIC_APP_URL.length > 0;
}

export function buildQuizUrl(quizId: string): string {
    return `${PUBLIC_APP_URL}/quizzes/${quizId}`;
}

export const authCookieName = 'codequest_session'

export function authCookieOptions() {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 24 * 60 * 60 * 1000,
    }
}

export function clearAuthCookie(res) {
    const { maxAge: _maxAge, ...options } = authCookieOptions()
    res.clearCookie(authCookieName, options)
}

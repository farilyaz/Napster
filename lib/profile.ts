export type ProfileUser = {
    email?: string | null;
    user_metadata?: Record<string, unknown> | null;
    identities?: Array<{ identity_data?: Record<string, unknown> | null }> | null;
};

function readString(source: Record<string, unknown> | null | undefined, keys: string[]) {
    if (!source) return null;

    for (const key of keys) {
        const value = source[key];
        if (typeof value === "string" && value.trim()) return value.trim();
    }

    return null;
}

function metadataSources(user: ProfileUser) {
    return [
        user.user_metadata,
        ...(user.identities || []).map((identity) => identity.identity_data),
    ];
}

export function getDisplayNameFromUser(user: ProfileUser) {
    const keys = ["full_name", "name", "display_name", "user_name", "preferred_username", "nickname", "login"];

    for (const source of metadataSources(user)) {
        const name = readString(source, keys);
        if (name) return name;
    }

    return user.email?.split("@")[0] || "Nap user";
}

export function getAvatarUrlFromUser(user: ProfileUser) {
    const keys = ["avatar_url", "picture", "avatar", "image_url"];

    for (const source of metadataSources(user)) {
        const avatarUrl = readString(source, keys);
        if (avatarUrl) return avatarUrl;
    }

    return null;
}

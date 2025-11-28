import { useState, useEffect, useCallback } from 'react';
import { AuthService } from '../services/AuthService';
import { User, UserRole } from '../types';

const mapRole = (role?: string): UserRole => {
    const value = (role || 'client').toLowerCase();
    return value === 'admin' || value === 'employee' ? value : 'client';
};

const adaptUser = (payload: any): User => ({
    id: payload.id,
    email: payload.email,
    name: payload.name || payload.email,
    role: mapRole(payload.role),
});

export function useServerSession(): [
    User | null,
    null,
    (user: User) => Promise<void>,
    () => Promise<void>,
    boolean,
    boolean
] {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);

    const loadCurrentUser = useCallback(async () => {
        try {
            setIsLoading(true);
            const user = await AuthService.currentUser();
            setCurrentUser(user ? adaptUser(user) : null);
            setIsError(false);
        } catch {
            setCurrentUser(null);
            setIsError(true);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadCurrentUser();
    }, [loadCurrentUser]);

    const createSession = useCallback(async (user: User) => {
        setCurrentUser(user);
    }, []);

    const endSession = useCallback(async () => {
        await AuthService.logout();
        setCurrentUser(null);
    }, []);

    return [currentUser, null, createSession, endSession, isLoading, isError];
}


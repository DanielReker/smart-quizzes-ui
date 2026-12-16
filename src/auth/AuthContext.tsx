import {createContext, useContext} from "react";
import type {FullNameDto, UserResponseRolesItem} from "../api/generated/model";

export interface AuthContextType {
    isAuthenticated: boolean;
    isRegistered: boolean;
    isAdmin: boolean;
    roles: UserResponseRolesItem[];
    token: string | null;
    userId: string | null;
    userLogin: string | null;
    userFullName: string | null;
    logout: () => void;
    register: (login: string, password: string, fullName: FullNameDto) => Promise<void>;
    login: (login: string, password: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
};

export interface UserInterface {
    id: string;
    name: string;
    email: string;
    lastLogin: Date | null;
    credits: number,
    diamonds: number,
    duckets: number,
    avatar: string;
    motto: string;
    figureConfiguration: any;
    roles?: string[];
    isStaff?: boolean;

    preferences: {
        allowFriendsRequest: boolean;
        allowFriendsFollow: boolean;
    };
}
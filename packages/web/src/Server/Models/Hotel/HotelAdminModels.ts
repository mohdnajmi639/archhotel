import { DataTypes, Model, Sequelize } from "sequelize";

export class WebRoomModel extends Model {
    declare id: string;
    declare name: string;
    declare description: string | null;
    declare type: string;
    declare lock: string;
    declare maxUsers: number;
    declare ownerId: string | null;
}

export class WebHotelSettingModel extends Model {
    declare id: string;
    declare value: number;
}

export class WebHotelFeedbackModel extends Model {
    declare id: string;
    declare userId: string | null;
    declare area: string;
    declare description: string;
}

export function initialize(sequelize: Sequelize) {
    WebRoomModel.init(
        {
            id: {
                type: DataTypes.UUID,
                primaryKey: true,
            },
            name: {
                type: DataTypes.STRING(32),
                allowNull: false,
            },
            description: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            type: {
                type: DataTypes.STRING,
                allowNull: false,
                defaultValue: "private",
            },
            lock: {
                type: DataTypes.STRING,
                allowNull: false,
                defaultValue: "open",
            },
            maxUsers: {
                type: DataTypes.INTEGER,
                allowNull: false,
                defaultValue: 25,
            },
            ownerId: {
                type: DataTypes.CHAR(36),
                allowNull: true,
            },
        },
        {
            tableName: "rooms",
            sequelize,
        }
    );

    WebHotelSettingModel.init(
        {
            id: {
                type: DataTypes.STRING,
                primaryKey: true,
            },
            value: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
        },
        {
            tableName: "hotel_settings",
            sequelize,
        }
    );

    WebHotelFeedbackModel.init(
        {
            id: {
                type: DataTypes.UUID,
                primaryKey: true,
            },
            userId: {
                type: DataTypes.CHAR(36),
                allowNull: true,
            },
            area: {
                type: DataTypes.STRING,
                allowNull: false,
                defaultValue: "general",
            },
            description: {
                type: DataTypes.TEXT,
                allowNull: false,
            },
        },
        {
            tableName: "hotel_feedback",
            sequelize,
        }
    );
}

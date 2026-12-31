import RoomUser from "../../../Users/RoomUser";
import PetCommand from "../PetCommand";
import RoomPetPlayFootballAction from "../../Actions/RoomPetPlayFootballAction";

export default class PetPlayFootballCommand extends PetCommand {
    async handle(roomUser: RoomUser): Promise<void> {
        if(this.roomPet.model.energy < 10) {
            this.roomPet.sendVocal("DISOBEY");

            return;
        }

        this.roomPet.action = new RoomPetPlayFootballAction(this.roomPet);
    }
}

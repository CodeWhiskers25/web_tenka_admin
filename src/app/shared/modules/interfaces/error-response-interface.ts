import ErrorResponseEnum from "../enums/error-response-enum";

export default interface ErrorResponseI {
    msg: string;
    status: ErrorResponseEnum;
    token?: string;
}

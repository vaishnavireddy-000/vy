"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueryAppointmentDto = exports.UpdateStatusDto = exports.CancelAppointmentDto = exports.RescheduleAppointmentDto = exports.BookAppointmentDto = void 0;
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
const swagger_1 = require("@nestjs/swagger");
class BookAppointmentDto {
}
exports.BookAppointmentDto = BookAppointmentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'doc-cuid-123', description: 'Doctor ID' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Doctor ID is required' }),
    __metadata("design:type", String)
], BookAppointmentDto.prototype, "doctorId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-10-15T10:00:00.000Z', description: 'UTC ISO start time' }),
    (0, class_validator_1.IsDateString)({}, { message: 'startAt must be a valid ISO-8601 UTC date string' }),
    __metadata("design:type", String)
], BookAppointmentDto.prototype, "startAt", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Follow-up consultation for blood pressure' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], BookAppointmentDto.prototype, "reason", void 0);
class RescheduleAppointmentDto {
}
exports.RescheduleAppointmentDto = RescheduleAppointmentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-10-16T11:00:00.000Z', description: 'New UTC ISO start time' }),
    (0, class_validator_1.IsDateString)({}, { message: 'newStartAt must be a valid ISO-8601 UTC date string' }),
    __metadata("design:type", String)
], RescheduleAppointmentDto.prototype, "newStartAt", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Rescheduling due to flight delay' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RescheduleAppointmentDto.prototype, "reason", void 0);
class CancelAppointmentDto {
}
exports.CancelAppointmentDto = CancelAppointmentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Schedule conflict, unable to attend' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Cancellation reason is required' }),
    __metadata("design:type", String)
], CancelAppointmentDto.prototype, "reason", void 0);
class UpdateStatusDto {
}
exports.UpdateStatusDto = UpdateStatusDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'CONFIRMED', enum: ['CONFIRMED', 'COMPLETED', 'NO_SHOW'] }),
    (0, class_validator_1.IsIn)(['CONFIRMED', 'COMPLETED', 'NO_SHOW'], {
        message: 'Status must be one of: CONFIRMED, COMPLETED, NO_SHOW',
    }),
    __metadata("design:type", String)
], UpdateStatusDto.prototype, "status", void 0);
class QueryAppointmentDto {
    constructor() {
        this.page = 1;
        this.limit = 10;
    }
}
exports.QueryAppointmentDto = QueryAppointmentDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'BOOKED', enum: ['BOOKED', 'CONFIRMED', 'RESCHEDULED', 'CANCELLED', 'COMPLETED', 'NO_SHOW'] }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QueryAppointmentDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 1, default: 1 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], QueryAppointmentDto.prototype, "page", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 10, default: 10 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], QueryAppointmentDto.prototype, "limit", void 0);
//# sourceMappingURL=appointments.dto.js.map
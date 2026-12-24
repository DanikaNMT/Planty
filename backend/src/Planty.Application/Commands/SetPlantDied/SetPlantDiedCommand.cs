namespace Planty.Application.Commands.SetPlantDied;

using MediatR;
using Planty.Contracts.Plants;

/// <summary>Without a date, the plant is alive again.</summary>
public record SetPlantDiedCommand(Guid PlantId, Guid UserId, DateTime? DiedAt) : IRequest<PlantResponse>;

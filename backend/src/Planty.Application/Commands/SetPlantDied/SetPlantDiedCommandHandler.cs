namespace Planty.Application.Commands.SetPlantDied;

using MediatR;
using Planty.Application.Common;
using Planty.Application.Interfaces;
using Planty.Contracts.Plants;
using Planty.Domain.Repositories;

public class SetPlantDiedCommandHandler(IPlantRepository plants, IPermissionService permissions)
    : IRequestHandler<SetPlantDiedCommand, PlantResponse>
{
    public async Task<PlantResponse> Handle(SetPlantDiedCommand request, CancellationToken cancellationToken)
    {
        var plant = await plants.GetByIdAsync(request.PlantId, cancellationToken)
            ?? throw new InvalidOperationException("We couldn't find that plant.");
        if (!await permissions.CanUserEditPlantAsync(plant.Id, request.UserId, cancellationToken))
            throw new UnauthorizedAccessException("You don't have permission to change this plant.");

        plant.DiedAt = request.DiedAt;
        await plants.SaveChangesAsync(cancellationToken);
        return PlantMapper.MapToResponse(plant);
    }
}

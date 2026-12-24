namespace Planty.Application.Commands.UpdateSpecies;

using FluentValidation;

public class UpdateSpeciesCommandValidator : AbstractValidator<UpdateSpeciesCommand>
{
    public UpdateSpeciesCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Description).MaximumLength(500);
        RuleFor(x => x.WateringIntervalDays).InclusiveBetween(1, 365)
            .WithMessage("Watering interval must be between 1 and 365 days");
        RuleFor(x => x.FertilizationIntervalDays).InclusiveBetween(1, 365)
            .WithMessage("Fertilization interval must be between 1 and 365 days");
    }
}

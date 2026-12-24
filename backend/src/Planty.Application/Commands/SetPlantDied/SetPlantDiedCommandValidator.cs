namespace Planty.Application.Commands.SetPlantDied;

using FluentValidation;

public class SetPlantDiedCommandValidator : AbstractValidator<SetPlantDiedCommand>
{
    public SetPlantDiedCommandValidator()
    {
        // A day of room, because it can already be tomorrow where the person is
        RuleFor(x => x.DiedAt)
            .Must(date => date is null || (date > new DateTime(1900, 1, 1) && date <= DateTime.UtcNow.AddDays(1)))
            .WithMessage("Choose a date that isn't in the future.");
    }
}

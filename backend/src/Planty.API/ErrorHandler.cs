namespace Planty.API;

using FluentValidation;
using Microsoft.AspNetCore.Diagnostics;

/// <summary>Turns exceptions into a JSON message that the app can show.</summary>
public class ErrorHandler(ILogger<ErrorHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        var (status, message) = exception switch
        {
            ValidationException e => (400, string.Join(" ", e.Errors.Select(x => x.ErrorMessage.TrimEnd('.') + "."))),
            UnauthorizedAccessException e => (403, e.Message),
            // Thrown by our own handlers when something doesn't exist
            InvalidOperationException { Source: "Planty.Application" } e => (404, e.Message),
            _ => (500, "Something went wrong on our side. Try again in a moment.")
        };

        if (status == 500) logger.LogError(exception, "Unhandled error on {Path}", context.Request.Path);

        context.Response.StatusCode = status;
        await context.Response.WriteAsJsonAsync(new { message }, cancellationToken);
        return true;
    }
}

using MediatR;

namespace ProjectCore.Application.Abstractions.Messaging;

/// <summary>Non-generic marker enabling pipeline behaviors to target commands specifically.</summary>
public interface IBaseCommand;

/// <summary>State-mutating command with no return payload.</summary>
public interface ICommand : IRequest<Unit>, IBaseCommand;

/// <summary>State-mutating command returning a response payload.</summary>
public interface ICommand<out TResponse> : IRequest<TResponse>, IBaseCommand;
